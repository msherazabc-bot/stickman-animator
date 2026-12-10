'use strict';

const ideaDialog = $('scriptIdea');
$('openScriptIdea').onclick = () => {
  if (playing) stop();
  $('scriptIdeaError').textContent = '';
  ideaDialog.showModal();
  $('scriptPremise').focus();
  $('scriptPremise').select();
};
$('closeScriptIdea').onclick = () => ideaDialog.close();

// The premise supplies the opening beat. Choose a small exchange that follows
// from the situation; the user can rewrite every word in the ordinary script box.
function dialogueFromIdea(premise, first, second) {
  const safe = name => name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const pair = new RegExp('^(?:' + safe(first) + '\\s+(?:and|&)\\s+' + safe(second) + '|' +
    safe(second) + '\\s+(?:and|&)\\s+' + safe(first) + ')\\s+', 'i');
  const opening = premise.replace(pair,'We ').replace(/^We miss\b/i,'We just missed').replace(/[.!?…]$/,'');
  let lines;
  if (/\b(bus|train|tram|ferry)\b/i.test(premise) && /\b(miss(?:ed)?|left|gone)\b/i.test(premise)) {
    const ride = premise.match(/\b(bus|train|tram|ferry)\b/i)[1].toLowerCase();
    lines = [opening + '.', 'How far is the walk?', 'Long enough to hear your whole story.',
      'Then I’m almost glad we missed the ' + ride + '.'];
  } else if (/\b(lost|lose|missing|misplaced|find)\b/i.test(premise) && /\b(keys?|tickets?|phone|wallet)\b/i.test(premise)) {
    lines = [opening + '.', 'When did you last have it?', 'When I put it somewhere safe.',
      'All right. Show me your safest pocket.'];
  } else if (/\b(interview|audition)\b/i.test(premise)) {
    lines = [opening + '.', 'Want to practise the first question?', 'Yes. Ask me something easy.',
      'What made you want to be here?'];
  } else if (/\b(coffee|tea)\b/i.test(premise)) {
    lines = [opening + '.', 'Shall I put the kettle on?', 'Only if you’ve got time to sit down, too.',
      'For that, I’ve got two cups.'];
  } else {
    const situation = opening + (premise.endsWith('?') ? '?' : '.');
    lines = [situation, 'What do we do first?', 'Let’s take it one step at a time. I’ll go first.',
      'Wait for me. I want to see how this turns out.'];
  }
  return lines.map((line,i) => (i % 2 ? second : first) + ': ' + line).join('\n');
}
$('writeIdeaDraft').onclick = () => {
  const premise = $('scriptPremise').value.trim().replace(/\s+/g,' ');
  const first = $('ideaFirst').value.trim(), second = $('ideaSecond').value.trim();
  const error = $('scriptIdeaError');
  if (!premise) { error.textContent = 'Enter a story idea first.'; $('scriptPremise').focus(); return; }
  const valid = /^[\p{L}][\p{L}\p{M}\p{N} .’'_-]*$/u;
  if (!valid.test(first) || !valid.test(second) || first.toLowerCase() === second.toLowerCase()) {
    error.textContent = 'Enter two different speaker names.'; return;
  }
  const prefix = scriptField.value && !scriptField.value.endsWith('\n') ? '\n' : '';
  const draft = dialogueFromIdea(premise, first, second);
  const end = scriptField.value.length;
  if (end + prefix.length + draft.length > scriptField.maxLength) {
    error.textContent = 'The script box is full. Shorten the existing script to add this draft.'; return;
  }
  scriptField.setRangeText(prefix + draft,end,end,'end');
  scriptField.dispatchEvent(new Event('input',{bubbles:true}));
  ideaDialog.close(); scriptField.focus();
  scriptField.setSelectionRange(end + prefix.length,end + prefix.length);
  $('scriptPlanStatus').textContent = 'Draft added. Edit the lines, then choose Preview shot plan.';
};
