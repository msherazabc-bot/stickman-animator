'use strict';

// Preview and Create share the exact cast, generated recordings and cut frames.
async function prepareScriptReview(draft) {
  const acting = $('scriptActing').checked;
  if (draft.review?.acting === acting) return draft.review.promise;
  const scene = sceneFromScript(draft.plan, draft.source, structuredClone(draft.figures), acting);
  const promise = prepareSequenceScene({scene});
  draft.review = {acting, promise};
  try {
    return await promise;
  } catch (error) {
    if (draft.review?.promise === promise) delete draft.review;
    throw error;
  }
}

const reviewDialog = $('scriptReview');
const reviewStage = $('scriptReviewStage');
const reviewSeek = $('scriptReviewSeek');
const reviewPlay = $('scriptReviewPlay');
let activeReview;

function reviewClock(review) {
  return review.audio ? review.audio.currentTime : performance.now() / 1000;
}
function drawReviewPosition(review) {
  const {part} = review;
  const frame = Math.min(part.count - 1, Math.floor(review.offset * part.scene.fps + 1e-8));
  if (frame === review.frame) return;
  review.frame = frame;
  drawFilmPart(reviewStage.getContext('2d'), reviewStage.width, reviewStage.height, part, frame);
  reviewSeek.value = frame;
  reviewSeek.setAttribute('aria-valuetext', 'Frame ' + (frame + 1) + ' of ' + part.count);
  const shot = shotAt(frame, part.scene);
  if (shot !== review.shot) {
    review.shot = shot;
    $('scriptReviewStatus').textContent = shot.name;
  }
}
function pauseScriptReview(review) {
  cancelAnimationFrame(review.animation);
  if (review.start !== null) review.offset = Math.min(review.duration, reviewClock(review) - review.start);
  review.start = null;
  for (const source of review.sources) source.stop();
  review.sources = [];
  reviewPlay.textContent = review.offset >= review.duration ? 'Replay' : 'Play';
}
function playScriptReview(review) {
  if (review.offset >= review.duration) review.offset = 0;
  const now = reviewClock(review);
  review.start = now - review.offset;
  if (review.audio) review.sources = scheduleMix(review.audio, review.audio.destination,
    review.offset, review.duration, now, review.part.media);
  reviewPlay.textContent = 'Pause';
  function tick() {
    review.offset = Math.min(review.duration, reviewClock(review) - review.start);
    drawReviewPosition(review);
    if (review.offset >= review.duration) pauseScriptReview(review);
    else review.animation = requestAnimationFrame(tick);
  }
  tick();
}
function closeScriptReview() {
  if (activeReview) pauseScriptReview(activeReview);
  activeReview = null;
}
reviewDialog.addEventListener('close', () => {
  if (!reviewDialog.open) closeScriptReview();
});
$('closeScriptReview').onclick = () => reviewDialog.close();
reviewPlay.onclick = () => {
  if (!activeReview?.part) return;
  if (activeReview.start === null) playScriptReview(activeReview);
  else pauseScriptReview(activeReview);
};
reviewSeek.oninput = () => {
  if (!activeReview?.part) return;
  const frame = +reviewSeek.value;
  pauseScriptReview(activeReview);
  activeReview.offset = frame / activeReview.part.scene.fps;
  drawReviewPosition(activeReview);
  reviewPlay.textContent = 'Play';
};

$('playScriptPreview').onclick = async () => {
  const draft = previewedScript;
  if (!draft || draft.source !== project || draft.fps !== project.fps) {
    clearScriptPreview();
    $('scriptPlanStatus').textContent = 'Preview the shot plan again for the current project and frame rate.';
    return;
  }
  if (playing) stop();
  stopSpeechPreview();
  stopEffectPreview();
  closeScriptReview();
  const review = {offset:0, start:null, sources:[]};
  activeReview = review;
  reviewPlay.disabled = reviewSeek.disabled = true;
  reviewStage.hidden = true;
  reviewSeek.value = 0;
  reviewPlay.textContent = 'Play';
  $('scriptReviewStatus').textContent = 'Preparing preview…';
  reviewDialog.showModal();
  try {
    if (draft.plan.some(line => line.beats.some(beat => beat.recording))) review.audio = effectContext();
    const [part] = await Promise.all([prepareScriptReview(draft), review.audio?.resume()]);
    if (!reviewDialog.open || activeReview !== review) return;
    review.part = part;
    review.duration = part.count / part.scene.fps;
    reviewStage.width = part.width;
    reviewStage.height = part.height;
    reviewStage.hidden = false;
    reviewSeek.max = part.count - 1;
    reviewPlay.disabled = reviewSeek.disabled = false;
    playScriptReview(review);
  } catch (error) {
    if (activeReview !== review || !reviewDialog.open) return;
    closeScriptReview();
    reviewPlay.disabled = reviewSeek.disabled = true;
    $('scriptReviewStatus').textContent = 'Could not play the preview. ' + error.message;
  }
};
