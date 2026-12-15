# Stickman Animator by Agi Agents

**Public beta** · [First animation](#make-your-first-wave) · [Type dialogue](#type-a-line-and-choose-a-voice) · [Record voice](#record-and-edit-a-line) · [Outfits](#dress-a-character) · [Personal and educational licence](LICENSE)

[![Stickman Animator by Agi Agents. Watch the 18-second demo.](media/github-cover.png)](https://msherazabc-bot.github.io/stickman-animator/media/stickman-animator.mp4)

**[Open Stickman Animator online](https://msherazabc-bot.github.io/stickman-animator/)** · [Public library](#public-library) · [Usage totals](https://msherazabc-bot.github.io/stickman-animator/usage.html)

Use **Find tools** to jump to [Text to motion](#turn-text-into-motion), [Video to keyframes](#capture-movement-from-a-local-video), [Joint limits & locks](#lock-hands-and-feet-or-limit-a-bend) or [Video size](#save-reopen-and-export). Searching for **Auto keyframes** opens the [rehearsal range controls](#smooth-a-movement-with-auto-keyframes) in **Advanced** mode. Set **In** and **Out**, then choose **Auto keyframes**.

Open **Welcome → Examples → First Lesson** to see Mina write “Good morning” while Jules takes his seat. Pause to change the chalkboard message. [Classroom walkthrough](#stage-a-lesson-in-school-classroom) · [Watch First Lesson](https://msherazabc-bot.github.io/stickman-animator/media/first-lesson.mp4)

In **Welcome → Examples → Up the Tree**, click the lion or a wooden rung to replace or remove it. **Undo** restores the original character or prop. [Edit the forest scene](#climb-onto-the-branch-in-forest-clearing)

Create animated scenes with editable characters, props, camera moves and dialogue. The hand-drawn character design is based on Agi’s sketch.

## See it in motion

[Watch Samir and Mina in *Shall we go?*](https://msherazabc-bot.github.io/stickman-animator/media/shall-we-go.mp4) · [Download the editable scene](https://raw.githubusercontent.com/msherazabc-bot/stickman-animator/main/media/shall-we-go.json)

This 12-second conversation switches from Urdu to Hindi. Save the JSON file, then choose **Project → Open project** in the animator. The five spoken lines are embedded so you can play it without downloading a voice model. To write your own lines, see [Type a line and choose a voice](#type-a-line-and-choose-a-voice).

[Watch the 18-second demo](https://msherazabc-bot.github.io/stickman-animator/media/stickman-animator.mp4) · [See the project gallery](media/gallery.png) · [Explore the editor](media/editor.png) · [Read the licence](LICENSE)

## Who can use it?

This release is **free for personal use and non-commercial teaching and learning**. You can share your own non-monetised animations without adding a credit. You retain your rights in your original work.

**Commercial use requires a separate paid written licence from Agi Agents.** This includes monetised videos, sponsored posts, client work, business use and paid courses. If you decide to monetise a personal project later, get permission first.

The source is available for inspection and private modification under the [full licence](LICENSE). The free licence does not allow resale, republishing the editor or distributing its assets separately.

## Find a tool

Choose **Find tools** beside the app name, or press **/** while working on the stage. On a phone, the button stays in the lower-right corner as you scroll. Browse the four groups or search by what you want to do.

- Type `outfit` and choose **Cast** to reach character clothing. Type `microphone` and choose **Record voice** to open the recorder. Recording begins when you choose **Start recording**.
- Type `film` and choose **Sequence** to open the film controls inside **Project library**. An **Advanced** label means choosing that tool also switches the editor to Advanced mode.
- Press **Enter** in the search field to choose the first result, **Tab** to choose another, or **Esc** to return to the editor. Playback and **Record voice** are also available together on the toolbar.
- Search **First Lesson** to open **Project gallery**, or **chalkboard** to open **Props** and select the board.

[See the Find tools menu in the editor](media/tool-finder.png)

## Make your first wave

[Open the animator](https://msherazabc-bot.github.io/stickman-animator/) in Edge, Chrome or Firefox. No account is required. The **Welcome** button brings back the start screen even if you tick **Skip welcome next time**. **Open editor** returns to the current stage. Use **New project** for a blank animation, **Examples** for a demo or **My projects** for a saved copy. **Resume** appears when a previous draft is available.

Choose **Make a first wave** to start a new scene. Save a named copy of any work you want to keep first.

1. Choose **Mina** or **Jules**, then **Add character**.
2. Press **Animate wave**. The editor creates 28 frames with a smiling expression. The wave lasts about 2.33 seconds at 12 timeline frames per second.
3. Choose **Play wave** to preview the movement.
4. Enter a unique copy name and choose **Save new copy**.
5. Choose **Export MP4** or **Export WebM**, depending on your browser. If video encoding is unavailable, the tutorial offers **Export GIF**. For MP4, choose **Save MP4** beside the preview. Choose **Close**, then **Finish** to return to your scene.

On a touchscreen, pause and drag a joint with one finger. On narrow screens and touch devices, use **Play** or **Pause** directly below the stage. Drag the frame slider to scrub, or use **‹** and **›** to step one frame at a time. The number beside the slider shows the current frame. Scroll below the stage for project controls and the full timeline.

To reach a small joint, choose **Stage view → 4×**, tap **Pan view** and swipe across the enlarged stage. Tap **Resume posing** to drag the joint. **Fit** returns to the full view and resumes posing. Try moving the hip, then choose **Project → Save (browser)**. Tap **Undo**, then **Load saved** to see the saved pose again.

**Walk to** eases into and out of each walk, with the forearms following the shoulders. **Wave** actions vary the elbow and hand positions. Automatic eye movement briefly eases between glances.

## Try the local AI bus cutaway

[Watch Mina and Jules miss the last bus](media/missed-bus-cutaway.mp4). To edit the example, choose **Project → Open project** and select [the saved scene](media/missed-bus-cutaway.json) in the `media` folder.

![Four frames from the export show the bus at the stop, pulling away, out of view, and the cut to Jules replying.](media/missed-bus-cutaway.png)

1. Start with an empty **Project → Start from script**. Choose **Start from an idea**, enter `Mina and Jules miss the last bus home.`, and choose **Add draft to script**.
2. Change Jules’s first reply to `Jules: Shall we walk home together?`. Leave **Automatic voices** and **Automatic acting** selected.
3. Set **Local AI cutaway** to **Last bus pulls away · 2s** and choose **Preview shot plan**. The bus appears as its own shot between the opening line and the reply. **Play preview** lets you watch and scrub across both cuts. Choose **Create new scene** to keep it. Before creating the scene, you can choose **Off** and preview again to go straight to Jules.

The bus now has a single-deck transit body, a glazed passenger door, a row of windows and a lit **24 CENTRAL** destination display. The editor fits its axles using the local SketchRNN drawing. Previously saved bus scenes also use this rendering when reopened. The portrait insert is rendered at 180 × 320. The roughly 3 MB bus model loads only when generating a bus. Saved projects carry the vehicle shape and dialogue for offline playback and export. [Magenta SketchRNN](https://magenta.withgoogle.com/sketch_rnn) · [Original bus checkpoint](https://storage.googleapis.com/quickdraw-models/sketchRNN/models/bus.gen.json)

### Type your own shot idea

1. Open **Find tools → Local AI cutaway**. In the script box, enter one speaker per line:

   ```text
   Mina: Here comes our bus!
   Jules: Just in time. Let’s get on.
   ```

2. Choose **Type a shot idea**. In **Shot idea**, enter `A blue bus arrives at the stop in the morning.` Leave **Automatic voices** selected and choose **Preview shot plan**. Look for **Blue bus arrives at the stop · morning** between the two speakers.
3. Choose **Play preview**. The bus enters from the left, slows and waits at the stop before Jules speaks. You can change the wording and choose **Preview shot plan** again. Choose **Create new scene** to keep the version you like.

Choose one bus or car and one movement per shot. Either vehicle can arrive, pull away or pass by. Try `A red bus pulls away at dusk` or `A green sedan drives past at night`. Supported colours are blue, red, green, yellow, orange, purple, white and black. Lighting supports morning, day, dusk and night. The shot plan shows the vehicle, movement and lighting before you create the scene.

[Watch the arrival example](media/bus-arrival.mp4) · [Open this editable scene with **Project → Open project**](media/bus-arrival.json)

![Frames from the export show the empty stop, the blue bus arriving, the bus at rest and the cut to Jules.](media/bus-arrival.png)

### Have a car pass the waiting cast

1. For a new example, open **Start from script**, leave **Local AI cutaway** off and enter these two lines. If you already have a scene with dialogue, go straight to step 3.

   ```text
   Mina: Is that our ride?
   Jules: Just a car. We’ll wait here.
   ```

2. Leave **Automatic voices** selected. Choose **Preview shot plan → Create new scene**.
3. Beside **Scene timeline**, choose **Add shot → Car drives past**. The two-second preview shows a red sedan in daylight. To change the palette, edit **Shot idea** and replace `at noon` with `at night`. The preview updates as you type. You can also choose **Bus arrives**.
4. Choose **Insert before Jules’s reply**. Play across the cut. The sedan passes the waiting cast, then Jules’s voice, caption and close-up start together. **Undo** removes the insert in one step and returns you to your previous frame. **Redo** brings it back.

Under **Edit details**, use **Placement** to pick a different spoken line, the playhead or the end of the scene. Set **Duration** to one to four seconds. **Replay** shows the shot again and **Cancel** leaves the scene as you opened it. The same vehicles are available under **Local AI cutaway** when planning a new script.

[Watch the red car pass](media/red-car-at-the-stop.mp4) · [Editable example for **Project → Open project**](media/red-car-at-the-stop.json)

![The waiting characters, the passing red sedan, the cleared road and Jules’s reply.](media/red-car-at-the-stop.png)

### Give Mina and Jules a reaction beat

1. Open the [red-car scene](media/red-car-at-the-stop.json) with **Project → Open project**. Click the **Red car passes by** shot on the timeline to move to its first frame.
2. Choose **Find tools → Reaction beat**. This opens **Action library → Reaction beat** in Advanced mode. Set **Who notices** to **Mina**, **Who reacts** to **Jules**, **Look toward** to **Left**, and **Pause after notice** to **Half a second**.
3. Click **Place reaction beat**. Mina looks and leans toward the arriving car. Jules follows it with his eyes, lowers his shoulders, then says “Just a car.” The pause sets the time between the two gestures. Your dialogue and camera cuts keep their timing.
4. Scrub the **Face** tracks to see the gestures without sound. Switch off **Camera & layers → Foreground / captions** to judge the silhouettes alone, then switch it back on. Click a Face cue to adjust its gaze or expression. **Undo** removes the whole placement in one step.

[Watch the reaction](media/missed-ride-reaction.mp4) · [Open the finished scene](media/missed-ride-reaction.json)

### Ride a bicycle up a hill

Open **Project gallery → Examples → The Hill Ride**. Mina rides upright while Jules leans forward and pedals harder. Pause halfway through to compare their knees, hands and posture in the same wide shot. [Watch the five-second example](media/the-hill-ride.mp4)

1. In your own scene, select the rider under **Pose & figures**. Under **Props → Library**, select **Bicycle** and click **Add prop**. Drag the bicycle to the start of the ride. **Backgrounds → Hill road** gives you a sloping road to follow.
2. Select **Relaxed** or **Hard pedalling** under **Riding style**. Click **Ride to**, then click the road where the wheels should stop. The rider starts on the saddle at the playhead. Click to the left for a leftward ride. Press **Esc** while choosing to cancel.
3. Scrub back to review the ride. The wheels follow the straight slope between the two points, the pedals turn, and the hands stay on the bars. **Undo** removes the ride in one step. To continue from the landing, choose **Ride to** again.

### Climb onto the branch in Forest clearing

Open **Project gallery → Examples → Up the Tree** to see the finished eight-second scene. Jules climbs the ladder and steps sideways onto the branch. The larger lion walks to the foot of the tree, plants its paws and looks up at him. [Watch Up the Tree](media/up-the-tree.mp4)

Click or tap the lion on the stage, even during playback, to open **Replace Lion from Cast**.

- Choose **Remove** below the Cast choices to leave Jules climbing on his own. One **Undo** brings the lion back with its walk and final look up. The lion is still available in Cast.
- To replace the lion, choose **Mina** or a character you saved to Cast. Press **Play** to see the replacement follow the lion’s route. **Undo** restores the original scene.

**Cancel** closes the picker. You can also focus the stage and press **Enter** to open it for the selected character. Each scene keeps at least one character, so **Remove** is disabled for the last one.

To edit the ladder, click or tap an exposed wooden rung. Playback pauses and **Edit Ladder** opens. Under **Replace with**, choose **Two-seat bench** and press **Replace** to put the bench on the same ground line. One **Undo** restores the ladder. To take it out entirely, click the rung again and choose **Remove**. **Undo** brings it back in its original position. Jules still performs his recorded climb after either edit. To move the ladder, drag the rung instead of tapping it.

1. To make your own version, open **Find tools → Scene templates**, select **Forest clearing** and choose **New from template**. It opens paused on frame 1 with Jules, the lion and the ladder ready to place.
2. Leave **Jules** selected. Grab a wooden rung and drag the ladder sideways along the path. Keep its feet on the ground and its top against the broad branch. You can also select **Ladder** in **Props** and use **Stage X → Set position**.
3. Under **Props**, leave **Lion** selected and choose **Climb to branch**. The playhead jumps to Jules’s landing. Play from frame 1 to watch the climb, his step onto the branch and the lion’s approach. Choose **Climb alone** to animate just Jules.
4. To try a different landing, **Undo** the action, move the ladder and choose **Climb to branch** again. The original template stays available for another scene.

For another project, add **Backgrounds → Forest clearing**, **Props → Library → Ladder → Add prop**, and **Cast → Saved characters → Lion → Add from cast**. Select the human character again before placing the climb. With the lion selected, **Walk to** also lets you click a destination on the ground.

### Open the door in Evening living room

Choose **Project gallery → Examples → Welcome Home** to watch the eight-second scene. From the blue evening porch, Jules opens the front door with his right hand. Warm light spills across the threshold. He pauses to look at the lamp, then the camera cuts inside as he walks to the sofa and sits. [Watch Welcome Home](media/welcome-home.mp4)

1. Open **Find tools → Scene templates**, choose **Evening living room**, then **New from template**. The scene opens on frame 1 with Jules outside and the door closed.
2. In **Props**, select **Front door** and choose **Open door and sit**. The playhead lands on the seated pose. Return to frame 1 and press **Play** to see the entrance.
3. To change the staging, **Undo** once. Choose **Front door**, **Sofa** or **Floor lamp** in **Props**, adjust **Stage X** and click **Set position**. Keep Jules to the left of the door and the sofa and lamp to its right. Select **Front door** and run the action again to fit the new positions.
4. To change the lighting, move to a frame, select **Floor lamp**, then choose **Switch lamp off** or **Switch lamp on**. The setting holds until the next lamp key. Leave it on at the start when creating an entrance with the light reveal.

### Record a conversation in Podcast studio

1. Open **Find tools**, search for **podcast**, and choose **Scene templates**. Select **Podcast studio → New from template**. Mina and Jules sit back in inward-facing lounge chairs. A round walnut table sits between them, with a floor microphone beside each chair.
2. Drag the tabletop to reposition it. Drag the base of either microphone stand to bring its microphone closer to its speaker. **Undo** restores the last placement. Click a speaker to replace them from Cast.
3. Under **Dialogue & voice recording**, select **Mina** as **Speaker** and **American English** as **Language**. Type a line in **Dialogue text**, choose **Preview voice**, then **Add spoken line**. At the reply, select **Jules**, choose **British English** and a **Voice**, then add his line. Both accents support all four voice presets. For your own delivery, use **Record voice** or **Import line at playhead**.

4. Leave **Automatic speaker cuts** checked in **Dialogue & voice recording**. The studio opens wide and holds that shot through the first speaker’s turn. Each change of speaker cuts to a close-up on the first frame of their line. Moving a reply on its dialogue row moves its cut too. To time the shots yourself, uncheck **Automatic speaker cuts** and move the cut handles on the **Shots** row. You can enable it in an older podcast project as well.

5. **Automatic listener reactions** is beside the camera option. After the first speaker change, a reply ending in a question mark gives the previous speaker a **Brow lift**. Other replies give them a **Small smile**. The expression eases in during the line and relaxes afterward. Short or overlapping turns can skip a reaction. With automatic cuts on, longer replies give the listener time on camera. Uncheck **Automatic listener reactions** to use only your own facial cues.

Open **Examples → Same Soup** to try it. Both chairs are in view for Mina’s opening question. The camera cuts to Jules on frame **39** for his British reply, then widens on frame **63** as Mina raises one brow. On frame **89** Mina begins “Tomato. Same soup, different vowels.” The camera catches Jules smiling from frame **110** while her voice continues. Click **Reaction · Mina** or **Reaction · Jules** on the **Shots** row, then press **Play** to watch that expression develop. The example includes speech, lip-sync and subtitles. Creating a new British line may download the speech model on first use. [Kokoro British English voices](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md)

Choose **Welcome → Examples → Who Put Friday on the Flyer?**, beside **Same Soup**, to play the three-minute interview. Mina and Jules discuss practical AI use after a flyer gives the wrong day for a repair café. The example loads when you select it and includes both voices and captions. Choose **Pause** to edit, or select a shot on the **Shots** row and press **Play** to hear that part. Use **Project library → Save new copy** to keep your edit.

### Stage a lesson in School classroom

Open **Project gallery → Examples → First Lesson** to see the eight-second example. Jules walks in from the corridor and sits at the front desk while Mina writes **Good morning**. The camera moves closer to the board after he sits so you can read her greeting. [Watch First Lesson](media/first-lesson.mp4)

1. Open **Find tools → Scene templates**, choose **School classroom**, then **New from template**. The wide shot starts with Jules in the doorway, Mina beside a blank chalkboard, and two desks with matching chairs.
2. With **Jules** selected, choose **Front chair** in **Props** and click **Sit down**. Jules walks to the chair and settles behind the front desk. To change his destination, move the chair before authoring the sit. The desk and chair have separate **Stage X**, **Stage Y** and **Set position** controls.
3. Return to **frame 1**, select **Mina** in the character selector, then choose **Chalkboard** in **Props**. Type **Good morning** into **Board text** and click **Write on board**. Starting both actions on frame 1 makes them play together. Keep the board within reach of Mina’s right hand.
4. Play from frame 1. To try different words, pause, select **Mina → Props → Chalkboard**, change **Board text** to **Quiz 2!** and click **Update writing**. This also works in the gallery example. Mina uses the original writing interval, so Jules’s entrance and the camera cut keep their timing. **Undo** restores the previous message.

Board text supports uppercase and lowercase English letters, numbers, spaces and common punctuation. Short messages wrap to fit the board. If a message would make the letters too small, the editor asks you to shorten it.

For another set, open **Props → Library**, choose **School desk** or **Chalkboard**, and click **Add prop**. The writing action is available when the chalkboard is selected.

The car’s roofline comes from a small statistical model fitted locally to 1,450 side profiles from Google’s Quick, Draw! car sketches. The editor samples that profile and adds the windows, lights and wheels. The source drawings are credited to Google and Quick, Draw! contributors under CC BY 4.0. [Dataset and attribution](https://github.com/googlecreativelab/quickdraw-dataset) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

## Start from a script

**Start from an idea.** Open **Project → Start from script → Start from an idea**. Try the prefilled idea, “Mina and Jules miss the last bus home,” or enter your own one-sentence premise and two speaker names.

1. Choose **Add draft to script**. Four lines appear in the normal script box. If it already contains dialogue, the new lines go underneath it.
2. Change Jules’s “How far is the walk?” to “Shall we walk home together?” You can rewrite or remove any line. The local starter uses dialogue templates for situations such as a missed ride, a lost item or an interview. Other premises get a general four-line exchange.
3. Choose **Preview shot plan**, then **Play preview** to hear your edit. Choose **Create new scene** when you want to animate that version.

Open **Project → Start from script**. Enter one line per shot. A speaker’s name followed by a colon assigns the line to that character. A line without a name goes to **Narrator**. For example:

```text
Mina: Ready?
Jules: I was born ready.
```

1. Leave **Automatic voices** selected and choose **Preview shot plan**. The animator generates one recording per line on your device and lists the cut times.
2. Choose **Play preview**. Mina asks “Ready?” in the wide shot. After a short pause, the camera cuts to Jules on the first frame of “I was born ready.” Choose **Pause** and drag the **Preview frame** slider to inspect the cut one frame at a time. Choose **Play** to continue or **Replay** when the scene finishes.
3. Choose **Close** or press **Escape** to return to the script. You can change **Automatic acting** and play the preview again using the same recordings. If you edit the wording, choose **Preview shot plan** again. When you are happy with the result, choose **Create new scene** to open it in the editor.
4. Names matching the current scene or saved Cast reuse that character’s appearance and voice preferences. Mina uses **Mina · warm** and Jules defaults to **Samir · warm** unless you’ve chosen a different voice for them. For three or more speakers, each shot shows its speaker.
5. The generated clips appear on their characters’ dialogue rows and are embedded in the project for reopening and export. To revise the performance, see [Type a line and choose a voice](#type-a-line-and-choose-a-voice). The speech bubble, dialogue clip and camera cut can each be edited on their own tracks after creation. **Undo** immediately after creation returns to the previous scene.

For a silent storyboard, clear **Automatic voices** before previewing. Cut times then use estimated reading lengths. Switch to **Advanced** for camera framing or **Export storyboard PNG**.

### Give script characters a reaction

**Write a recorded laugh into a line.** Try `Jules: [laugh] I was born ready.` with **Automatic voices** selected. Jules plays a short excerpt of the first recorded laugh, then speaks his words in the same shot. Place the cue before, between or after words. Use `[laugh 2]` for the second recording. A whole line such as `Mina: Haha!` also plays the first laugh. **Automatic acting** adds a matching **Soft laugh** face cue. Clear **Automatic voices** for silent acting.

Leave **Automatic acting** selected beside **Automatic voices** in **Project → Start from script**. You can change the acting choice after **Preview shot plan**, right up to **Create new scene**. It also works with silent speech bubbles.

Play the Mina and Jules script above. Mina looks toward Jules and raises one brow for “Ready?” Watch Jules’s eyes move toward her in the pause. The cut lands on “I was born ready.” He gives one small nod as he speaks. The animator uses question punctuation and changes of speaker to place these cues. In a scene with one visible speaker at a time, their gaze stays centred.

To change the performance, select a cue on the character’s **Face** row. Use **Animation → Face → Fine-tune** in **Advanced** mode to edit the gaze or **Brows**. To remove just the nod in this example, select Jules’s **Nod** cue at the start of his reply and choose **Remove face cue**. His voice, speech bubble and camera cut keep their timing. Use **Undo** to restore the nod.

### Record a script in your own voice

**Dictate editable words.** In **Project → Start from script**, place the cursor in the script box and choose **Speech to text**, beside **Record script**. Allow the microphone and speak. Confirmed words appear at the cursor. Choose **Stop dictation**, correct any words, then choose **Preview shot plan**. For a conversation, enter a speaker’s name and colon at the start of each line, such as `Mina: Ready?`. You can type the name first and dictate the dialogue after it.

For an English browser language, **Speech to text** loads a bundled English recognizer the first time you click it. Wait for **Listening in English**, speak a line and pause. Words being recognised appear below the button; a pause or **Stop dictation** commits the words to the script box. Audio is processed on your device. Keep the `voice-packs/dictation` folder with the editor. Other browser languages use the browser’s speech service when available and may process audio online. If that service fails, click the button again for local English. The local recognizer uses [Vosk](https://github.com/ccoreilly/vosk-browser) and the [small US English model](https://alphacephei.com/vosk/models).

Dictated text follows the same **Automatic voices** workflow as typed text. To keep the sound of your own recorded performance, use **Record script**.

1. Open **Project → Start from script → Record script**. **Speakers in order** starts with Mina and Jules. For a solo scene, enter one name.
2. Choose **Start recording**, allow microphone access and read the whole exchange. Pause for about a second between speakers. Laugh out loud wherever it belongs. Choose **Stop recording** when finished. A take can last up to 60 seconds.
3. Listen back and check the speaker beside each detected turn. The editor uses quiet pauses and assigns names in order. If a long pause splits one speaker’s line, assign both turns to the same person. Choose **Record again** to redo the take.
4. Choose **Use recording → Play preview**. The scene uses your actual voice, laughter and pauses. The character’s mouth follows the recording, and the camera cuts as each new turn begins. Choose **Create new scene** to edit it. The audio is embedded when you save. To add written captions, enter the wording in the editor. Microphone recordings have no automatic transcript.

### Compare whole-scene styles

For the exact frames pictured below, create the Mina and Jules script with **Automatic voices** and **Automatic acting** cleared and pause on frame **10**. Use **Scene style** beside **Backgrounds** below the stage. The choice covers every shot, including the set, props, characters, titles and speech bubbles.

- **Whiteboard** uses dark marker outlines and light hatching on an off-white board.
- **Pixel art** uses a reduced colour palette and a low-resolution grid with sharp pixel edges.
- **Retro TV** adds horizontal scanlines, a warm tint, slight colour bleed and darker screen corners.
- **Blueprint** draws pale outlines on a dark blue drafting grid.
- **Newsprint** uses dark ink and halftone dots on warm paper. Look at the shading on Jules’s cap in close-up.
- **Original** restores the scene’s own artwork and colours.

Switch between presets on the same frame. In the default 12 fps script, pause on frame **25** to compare Jules’s reply. Press **Play** to see the cut in context. The selection carries through to storyboards, video exports and Sequence. Save and reopen the project to continue with that look. **Undo** reverses a style change.

![Mina and Jules in the same two shots, shown in Whiteboard, Pixel art and Retro TV.](media/scene-style-comparison.png)

**Try Blueprint and Newsprint on the missed-bus scene**

1. In an empty **Project → Start from script**, choose **Start from an idea**. Enter `Mina and Jules miss the last bus home.`, keep Mina and Jules as the speakers, then choose **Add draft to script**.
2. Change Jules’s first reply to `Jules: Shall we walk home together?`. To match the frames below, clear **Automatic voices** and **Automatic acting**. Choose **Preview shot plan**, then **Create new scene**.
3. At the default 12 fps, compare **Blueprint** and **Newsprint** under **Scene style** on frame **10** for Mina’s line and frame **49** for Jules’s close-up. Choose **Original** to return to the scene’s colours.

![Blueprint and Newsprint side by side. The opening wide shot shows Mina speaking. The second shot cuts to Jules asking if they should walk home together.](media/scene-style-print-comparison.png)

## Start with a scene

From **Welcome**, choose **Examples** to browse the editable scenes, or **Open editor** to start with the controls below.

1. Start in **Beginner**. Choose **Project gallery → Examples**, click a picture and pause playback. Drag a joint or change an expression. The examples open as fresh copies.
2. Switch the mode at the top to **Advanced** for the full walkthroughs below, including **Fine-tune**, dialogue, cameras, detailed timing, templates and **Sequence**. Switching keeps your animation and playhead. The browser remembers your choice when local storage is available.
3. Under **Project gallery → My projects**, open your **Save (browser)** project or a named copy. Use **Project library → Save new copy** to keep multiple versions. The poster shows the frame you saved. Older projects may show an initial instead.
4. To try recovery, save a scene with **Save (browser)**. Rename it, click outside the name field and wait for **Draft saved**. Open another example and reload. Click **Resume** beside the draft name or choose **Project gallery → Recovery** and select its picture. It opens an editable copy at the frame captured with the edit. **Load saved** still opens the earlier manual save.

The editor saves a draft about half a second after the last edit. It also tries to save pending edits when switching scenes or leaving the tab. **Recovery** keeps the latest snapshot from each of the five most recently edited sessions, so repeated edits in one scene update one card. A sudden shutdown can lose the last change. If the editor warns that the draft is only in this tab, use **Download project** before closing. Browser data is local to this site and profile. Clearing it removes saved work. Use **Open project** to restore a downloaded backup.

For offline use, choose **Code → Download ZIP** on GitHub, extract the folder and open `index.html`. Keep the scripts and stylesheet together. Generating new speech requires a first-use voice download unless the files are already cached locally. Existing dialogue plays offline.

### Manage saved projects

Open **Project gallery → My projects → Manage** beneath a thumbnail. Enter a different **Copy name** and choose **Duplicate** to keep the original or **Rename** to change its library label. Duplicating uses the saved version. Save pending changes first if you want them included. Renaming the browser save changes the name inside that save. **Delete** requires **Confirm delete**. **Cancel** leaves the copy untouched. Deleting removes the selected saved copy and poster permanently. The open scene and recovery drafts remain separate.

### Public library

[Open Stickman Animator](https://msherazabc-bot.github.io/stickman-animator/) and choose **Welcome → Examples** to see the gallery. You can also open **Project → Public library** in the editor. Choose an example and press **Pause** to edit it.

**GitHub & guide ↗** opens the public repository and instructions.

| Button | What to try |
| --- | --- |
| **Play First Lesson** | Change what Mina writes on the board while Jules takes his seat. [Watch the example](https://msherazabc-bot.github.io/stickman-animator/media/first-lesson.mp4) |
| **Play Same Soup** | Hear Mina and Jules say “tomato” in American and British English. Watch the listener react as each speaker finishes. |
| **Play Who Put Friday on the Flyer?** | Play or edit the full three-minute AI interview, with both voices, captions and camera cuts. |
| **Play Welcome Home** | Open the front door, reveal the warm lamp light and sit on the sofa. [Watch the example](https://msherazabc-bot.github.io/stickman-animator/media/welcome-home.mp4) |
| **Play Up the Tree** | Move the ladder and watch the lion look up as Jules reaches the branch. [Watch the example](https://msherazabc-bot.github.io/stickman-animator/media/up-the-tree.mp4) |
| **Play The Hill Ride** | Compare Mina’s upright ride with Jules leaning into the hill. [Watch the example](https://msherazabc-bot.github.io/stickman-animator/media/the-hill-ride.mp4) |
| **Play The Funniest Interview** | Try animated speech bubbles, a title banner and six spoken lines. Mina interviews Jules, who keeps answering a little too soon. |
| **Play Two Strangers, One Bench** | Watch Samir and Osaka share a bench, exchange Arabic greetings, shake right hands and walk away. |
| **Play Coffee Break** | Watch the right-facing walk, seated pickup and sip. Pause on frame 58 for the close-up. |
| **Play phone pickup** | Explore the camera cuts and one-handed wave in *The Call*. |
| **Play bus-stop demo** | Edit gestures and dialogue in *Right on Time*. |
| **Play cup handover** | Follow the coffee cup as it changes hands. |

Opening a demo replaces the current scene. Use **Project library → Save new copy** or **Download project** first to keep your work. The bundled examples always reopen as fresh copies. Your browser saves are private to the current browser profile and site. To move a project from an old local preview, use **Download project** there and **Open project** on the live site. You can also add any example under **Project library → Sequence → Scene to add**.

**Project** opens at the top of the sidebar. Expand **Project library** for named copies, reusable **Scene templates** and **Sequence**. **Export** sits directly below **Project** and shows the current scene’s output size. Change **Stage** below the canvas to see that size update. Use **Sequence → Export video** for a whole film.

Find **Pose & figures**, **Props**, **Cast**, **Face** and **Action library** under **Animation**. **Sound & text** groups voice, dialogue, effects and captions. **Framing** contains **Camera & layers**. Click a section heading to open it or fold it away.

**Undo** and **Redo** are beside the animator name. Status and save messages appear along the bottom. On wider screens the frame counter, thumbnails and pose controls sit to the right of **Scene timeline**. On narrow screens, scroll below the tracks to find them.

Press **Pause** to edit. Drag the scene slider, click the waveform, or choose a frame thumbnail to seek. The frame counter starts at 1. At 12 fps, 12 frames make one second.

The **Voice**, **Phrases**, **Dialogue** and **Face** rows appear when they have content. Actor and **Sound effects** rows stay available as drop targets. Drag a block to move it, or drag its edge to trim it.

During playback, the vertical playhead lines up the voice waveform with the actor and sound tracks. If the browser briefly stalls, the preview can show a missed pose on the next refresh while the voice keeps playing. After a longer interruption, the picture jumps to the current time. Turn off **Loop** to stop on the last pose. Changing the frame rate pauses the preview so you can restart at the new speed.

The thumbnail strip shows eight frames at a time. To check a pose, drag a joint on the stage and release it, then click nearby thumbnails to see how the movement reads. The stage follows your hand while you drag. On release, the strip updates every affected preview, including later frames that hold the same pose. Recently visited thumbnails are reused automatically as you scrub back and forth.

## Edit from the keyboard

Click the stage or Tab to **Animation stage**. Choose **Shortcuts** beside the playback controls, or press **?**, for the in-editor reference. Escape closes it. Text fields and sliders keep their normal keys, and a focused dialogue cue, face cue or cut divider keeps its arrow-key timing controls.

| Keys | Action |
| --- | --- |
| Space | Play or pause |
| Left / Right arrow | Pause and step one frame |
| Shift + Left / Right arrow | Jump to the previous or next cut; at the outer boundary, jump to the first or last frame |
| Home / End | Jump to the first or last frame |
| I / O | Mark the current frame as the rehearsal range’s In or Out point |
| L | Play the marked range on repeat |

Try this in **Play phone pickup**: focus the stage, press **Home**, then **Shift + Right** to reach the close-up on frame 19. Press **I**, advance several frames with **Right**, press **O**, then **L** to rehearse the pickup. Press **Space** to pause.

## Zoom in on timeline edits

Open **Play phone pickup**, pause, and seek to frame 25, where the phone attaches to the hand. Under **Scene timeline**, set **Timeline zoom** to **4×**. The view centres on the playhead. Scroll horizontally to inspect nearby frames and vertically to compare the sound and prop tracks. The frame ruler, waveform, rehearsal band and character tracks all use the same scale.

Click the **Frame** ruler to seek. If you scroll away, **Center playhead** brings the current frame back into view. **Fit scene** restores the overview. Zoom affects editing only; the scene duration and exported framing stay the same.

## Rehearse a few seconds across tracks

Choose **Play phone pickup**, pause, and click **Loop range**. The demo opens with frames 1–27 marked in the **Rehearsal** row. Each pass starts before the ring and includes the glance, reach and pickup. Press **Pause** when you want to edit.

- Drag across an empty part of the Rehearsal row to mark a range in either direction. Drag the highlighted band to move it or an edge to trim it.
- For precise timing, type the first and last frame into **In** and **Out**. Both endpoints play. For example, set In to 1 and Out to 12 to isolate the glance before most of the reach.
- Use **Loop range** for this marked interval, or **Loop selection** for a single selected phrase, sound or action. **Clear range** removes the rehearsal mark.
- Choose **Export range WebM** beside **Loop range** to download the marked frames and their audio. For a first clip, use the phone demo’s frames 1–27. At 12 fps that gives 2.25 seconds. A range starting mid-ring includes the part of the sound heard from that frame onward.
- Keep the editor tab visible during recording. The range filename includes its first and last frame numbers. The mark is saved with the project, and **Export WebM** in the Export panel records the full scene.

## Smooth a movement with Auto keyframes

1. Switch to **Advanced**. Open **Project → Public library → Play Two Strangers, One Bench**, pause and select **Samir**.
2. On the **Scene timeline**, set **In** to **193** and **Out** to **288**. Choose **Auto keyframes** to preview Samir’s wave. Both endpoints are included.
3. Choose **Play preview** to loop the movement silently. Choose **Pause preview** or drag the slider to inspect a frame. Toggle **Show original** to compare the same frame. **Previous key** and **Next key** jump between proposed keys.
4. Try **Light**, **Balanced** or **Strong** under **Smoothing**. They allow up to 1, 4 or 10 stage units of joint movement from the original at each timeline frame. The preview reports the largest hand or foot shift. With **Balanced** and **Keep existing keys** selected, this example gives 23 keys across 96 frames and a maximum shift of 3.55 stage units.
5. **Cancel** discards the preview. **Apply keyframes** commits the proposal and moves to its first key. **Undo** restores the whole edit and your previous playhead position. **Redo** brings it back.
6. Open **Pose timing** to change **Key pose at playhead** or adjust the **Transition** between keys with **Apply timing**. You can drag joints on the stage as usual. Save and reopen the project to continue editing.

The tool runs offline and smooths the selected actor’s existing body poses between keys. It keeps the original frame count. Leave **Keep existing keys** checked to protect marked poses. Clear it to simplify a densely keyed track. Explicit transition markers stay protected. Cuts, prop changes and hand contacts anchor the motion, and planted feet stay in place. The tool skips action blocks, hidden frames, vehicle cutaways, cycling, climbing and frames beyond the actor’s last pose. Choose a range with at least two frames and some editable poses.

## Edit several frames together

Select the actor and mark **In** and **Out** on the **Scene timeline**, or drag across the **Rehearsal** row. Both endpoints count. Click **Edit range** to see the actor’s name and selected frames.

- **Retime** changes the **New length (frames)**. Increasing the length slows the movement. The editor fills in the extra poses and keeps the prop in the hand.
- **Move** removes the poses and inserts them at **Start at frame** in the resulting track.
- **Copy** inserts a second set of poses at **Start at frame**, shifting later poses forward.
- **Delete** removes the poses and closes the gap. Choose **Delete frames** to commit.

Choose **Apply** for a retime, move or copy. The highlighted range follows the edit. **Undo** reverses the entire operation, including prop contacts. Other actors, audio, captions and camera keys keep their scene timing. Keep action blocks together when moving or copying them. To retime a library action, drag its block edge.

**Slow the automatic coffee pickup.** Start with **Scene templates → Bus stop → New from template**. On frame **1**, choose **Coffee cup** in **Props** and click **Pick up**.

1. Set **In** to **19** and **Out** to **34**. The walk ends at the first marked pose.
2. Click **Edit range**, choose **Retime**, enter **31** for **New length (frames)** and click **Apply**. The new range is **19–49**. The time between its first and last poses has doubled.
3. Click **Loop range** to review the reach and lift. The right hand grips the handle on frame **31**. The cup rises upright and reaches its final height on frame **49**. The full scene lasts eight seconds.

## Time a sound to the phone pickup

1. Open **Play phone pickup** and pause. Find **Phone ring** on the **Sound effects** row. It starts on frame 4 and ends on frame 24. On frame 25 the phone attaches to the hand and the ring is silent. Watch the close-up as the handset turns upright beside the caller’s ear.
2. Click the ring block to audition its interval with the scene mix. Choose **Loop selection** to repeat that interval. To hear the transition into silence, start ordinary playback a few frames before the block ends.
3. Drag the middle of the block to move the whole recording. Drag the left edge to skip the beginning of the recording, or the right edge to shorten the ending. Pull an edge back out to restore available audio. Clips on the effects row need separate time ranges.
4. Select a clip, then adjust **Selected clip volume** in the **Sound effects** panel. The **Bench tap** starts on frame 74, when the phone touches the seat. Move it two frames later and play the release to hear the difference. **Undo** restores the timing.
5. Under **Sound & text → Sound effects → Sound**, choose **Phone ring**, **Bench tap**, **Laugh 1** (about 5 seconds) or **Laugh 2** (about 4 seconds). Click **Preview sound** to listen without changing the scene, or **Stop preview** to end playback. Seek to a free range and click **Add at playhead**. You can also drag that button onto the effects row. **Import sound** adds a browser-readable audio file to the project's sound menu. Choose where to place it afterward. Select a block and choose **Remove selection** to remove that instance. The two recorded laughs are optional. Adding one embeds the recording in your project. For a matching face cue, select a character and use **Face → Reaction** separately.

## The Funniest Interview

Save a copy of any work in progress, then choose **Project → Public library → Play The Funniest Interview**. This 12-second square scene includes six animated speech bubbles, a title banner, reaction lettering and six spoken lines. Mina and Jules use synthetic English voices generated offline. The recordings are bundled with the demo, so playback needs no speech service. It runs at 24 timeline frames per second with **Export → Motion → Smooth 30 fps** selected.

The opening banner sits below the chairs so the question has room above Mina. Watch the bubble switch to Jules as he answers. At frame **210**, an ellipsis appears as Mina smiles. Jules gives a tentative smile back, then Mina glances down at the notebook. At **282** the **?!** is on Mina’s side as Jules answers. See [Comic storytelling](#comic-storytelling) to change these effects.

1. Play with sound. At frame **169**, Jules points and interrupts Mina. She recoils, then holds a silent stare. Compare frames **210** and **225** to see the change of expression during the quiet pause. Both keep their feet planted, and Mina keeps hold of the notebook.
   - Each character’s **Dialogue** row has three spoken lines. Drag a clip to move its sound and lip-sync together. The **Face** reaction and caption stay at their own times. Move those separately if you change the timing of the joke.
   - For a different voice, remove the chosen clip, set **Dialogue → Speaker** and use **Import line at playhead** in the empty space. Select the line and choose **Bake line lip-sync**. The bundled lines already have lip-sync. Keep **Smooth 30 fps** and use **Export MP4** for a video with sound.
2. Select Mina and open **Animation → Face → Face style**. Switch from **Comic** to **Original** or **Expressive**, then back to **Comic**. Her seated pose and grip stay in place. Jules keeps his own face.
3. Try **Head → Oval**, **Hat → Beanie** and a new **Skin** colour. In **Cast**, change **Hair** or the **Main** and **Trim** colours. Comic uses the outfit colours for the hat. Select Jules to see the **Square** head and **Cap**.
4. **Left hand** and **Right hand** default to **Auto**, which follows the animated poses. Choose **Relaxed**, **Open**, **Point** or **Grip** to hold that shape for the entire scene. This changes the fingers only. Use **Props → Attach to** to connect an object to the wrist.
5. To reuse the characters, choose **Cast → Saved characters → Mina** or **Jules** and click **Add from cast**. To keep a variation, change **Character name** before **Save to cast**. The set is also available under **Backgrounds → Interview studio** and the notebook under **Props → Library → Notebook → Add prop**.

## Two Strangers, One Bench

[Open the animator](https://msherazabc-bot.github.io/stickman-animator/), save a copy of any work in progress, then choose **Project → Public library → Play Two Strangers, One Bench**. The 28-second scene has 672 editable frames at 24 fps. **Export → Motion → Smooth 30 fps** is already selected for playback and video export. Turn on sound for four captioned lines with synthetic voices. Each line is a separate editable dialogue clip.

1. Pause at frame **155**. Samir, on the left, wears a white Saudi jubbah and a red-and-white shemagh. Osaka has settled into the right seat in a teal kurta and gold shalwar. Select either character and open **Animation → Cast → Outfit** to change the clothes or **Headscarf**. Drag the playhead back to see his approach and the weight shift onto the bench.
2. At frame **241**, open **Animation → Cast → Drawing style**. Try **Classic** for a line body, **Modern** for a rounded shirt or **Cartoon** for a larger face. **Original** restores the earlier rendering. The change affects the selected actor throughout the scene. **Proportions** controls limb lengths separately. Choose **Cartoon** again, then **Save to cast** to reuse Samir.
3. At frame **241**, compare **Face → Face style → Original** with **Expressive**. Leave **Drawing style** on **Cartoon** so only Samir’s face changes. Switch back to **Expressive**. Play the **Salam** shot from frame **241**. Samir waves and says “Assalamu Alaikum” at frame **244**. Osaka answers “Wa Alaikum Salam” at frame **295** as Samir leans in. Compare **443** and **456** to see Samir start laughing before Osaka joins him. Scrub frames **543–561** to see their right hands meet and move together twice while both left hands stay free. Play through the end to see the staggered departure. The expressions, camera shots and captions can all be edited. Use **Project library → Save new copy** to keep a version.
4. For your own scene, select **Autumn park** as the background, then choose **Props → Library → Furniture → Two-seat bench → Add prop**. Place it before generating motion. Select a standing actor, select the bench and click **Sit down**. The nearest available place is chosen automatically. Use **Cast → Add from cast** for the second person and repeat **Sit down** with the same bench. Each actor needs a separate place. Select either actor and the bench to **Stand up**.
5. On a standing actor, choose **Walk to** and click the floor. Illustrated styles add a forward lean, arm swing and toe rotation to the planted steps. Existing saved frames keep their poses until you generate a new walk. When paused, a footer hint flags close heads, knees, feet or crossing legs. Check intentional contact before moving either actor. The hint stays out of exports.

Use **Main** and **Trim** to recolour the shirt. Classic keeps a simple line body with the standard outfits. The new styles share the same editable hand and foot targets. Check close-ups and handheld props when switching to a larger head. Existing projects without a drawing style use **Original**.

## Walk to a destination

1. Pause on the starting frame and select the actor in **Pose & figures**. Click **Walk to**, then click the floor where you want the actor to stop. Press **Esc** or click **Walk to** again to cancel before choosing a spot.
2. The playhead moves to the landing frame. Step back to review the walk. Distance, leg length and scene FPS determine how many frames it takes. The generated poses are editable. **Undo** removes the whole walk in one step.
3. Use a clear stretch of the actor’s track. The walk replaces body movement over those frames and extends the track if needed. Later poses move relative to the landing. Whole-body actions and upcoming pickups need enough room for the walk to finish first.

**Try the coffee run.** Choose **Play bus-stop demo**, pause on frame **1** and select **Commuter**. Click **Walk to**, then click the brown cup on the shelf. For a prop with a planned pickup, the actor walks to the standing position used for that grip. In this scene the commuter arrives on frame **19**. Return to frame **1** and play. He checks his watch, looks at the cup, takes the handle on frame **51** and lifts it upright by frame **59**. For a new pickup, select the stage prop in **Props** and click **Pick up** to generate both the walk and the lift.

## Phase 8.1–8.5 studio tools

Use **Find tools** to open the editors below. All five updates work locally. Changes are stored in the project, including named markers, expressions and environment objects.

### Select, move and retime poses

1. Select the actor and open **Scene timeline → Keyframe editor**. The editor starts on the rehearsal range or playhead. Diamonds show marked poses. Increase **Zoom** to spread out crowded frames.
2. Drag across empty space to select consecutive frames, Shift-click to extend, or enter **First** and **Last**. A single frame works too. Drag the shaded band to move the poses, or drag its orange right edge to change their duration.
3. To duplicate the selection choose **Copy range**, set **Insert at** and choose **Paste range**. To move instead, use **Move**. The editor inserts frames and shifts later poses. Copy again after each edit.
4. For precise timing enter **Length** in frames, select a **Speed curve** and choose **Retime**. **Ease in** starts slowly, **Ease out** slows near the end and **Ease in and out** does both. The editor protects prop contacts. Keep action blocks whole and resize them on their own tracks.
5. Enter a **Marker name** and choose **Mark first frame**. A gold marker appears on the scene timeline. Select it in the list and choose **Go to marker** or **Remove marker**. Markers, dialogue and camera cuts keep their scene times when poses move.
6. Choose **Done** to close. Each change applies immediately and has its own **Undo**. Use the main **Timeline zoom** control to inspect the existing actor, prop, camera and audio tracks together.

### Stage a hug or open a door

- Place two standing human actors near each other with free hands, unlocked feet and room to approach. In **Pose & figures → Interactions**, select **With**, choose **Hug** under **Interaction**, then **Apply interaction**. The actors step together, reach around each other and return. **Undo** restores both tracks. **Handshake**, **High-five** and passing a held prop remain available.
- In **Props**, choose a closed door under **Prop**. Stand close to the handle with the nearer hand free. Choose **Open nearby door**. The hand reaches for the knob, follows its arc and releases. If the full arc is out of reach, move the actor or door closer. **Open door and sit** is still available in the evening demo.
- These tools check reach and conflicting actions. The hug also checks head clearance and nearby actors. They do not simulate collisions with every object. Use an unanimated interval because the new gestures write poses there.

### Direct a conversation and save expressions

1. Start with dialogue clips on two actors’ tracks. In **Face → Dialogue director**, choose **Mutual gaze, blinking and eye movement**, **Listener reactions** and **Smooth lip sync** as needed. For automatic close-ups enable **Add speaker cuts between existing shots**.
2. Choose **Direct conversation**. The editor adds editable cues at line starts. A question suggests a thoughtful response and an exclamation suggests surprise. Existing cues at the same frame take priority. Mouth smoothing uses adjacent audio samples and respects manual corrections. It does not generate speech. Use **Undo** to reverse the pass.
3. In **Face**, choose an expression and adjust its sliders. Open **My expressions**, enter a **Name**, choose **Save expression**, then **Done**. Move to another frame or actor, reopen **My expressions**, select the saved preset and choose **Apply expression**. Reusing a name updates the preset. Deleting a preset leaves applied cues intact.

### Build a room or an outdoor set

1. Open **Backgrounds → Environment designer**. Choose **Location** or use **Keep background** to retain the current colour, scene or imported image. For your own image, use **Import background image** before opening the designer.
2. Select **Object** and choose **Add object**. Drag the object in the full-stage preview. Use **Selected** for overlapping items, then adjust **Size** and **Layer**. Try a window, rug and chair indoors or a tree in the foreground of a park.
3. For a usable seat or table, select the furniture and choose **Make interactive**. On apply it moves to **Props** with its normal furniture depth. Other objects remain decorations. Edit them by reopening **Environment designer**.
4. Try **Sunset** or **Night** under **Light** and enable **Rain**. Choose **Apply environment** or **Cancel**. Background decorations follow the background layer. Foreground decorations, lighting and rain follow the foreground layer. The preview shows the full stage before camera framing.

## Phase 9.4 — Direct an editable film

Open **Pose & figures → Scene director** or search **Film mode** in **Find tools**. Single-scene commands and **Create scene** are still available with **Film mode** off.

### Try the coffee spill

1. Choose **Coffee spill example**. It turns on **Film mode** and loads a two-scene story. Give **Lead**, **Friend** and **Third actor** distinct names. The third role is called Waiter in scripts. **Pace** controls the timing of the whole film.
2. Choose **Preview film**. The friends arrive outside, then the story cuts to the restaurant. One orders while the other checks a phone. The waiter enters, tips the cup and spills coffee. Watch for the group reaction and the final wide shot.
3. Use **Play preview**, the frame slider, **Jump to scene** or a shot in the list. Frame numbers in the list count from the beginning of the film. Editing the input clears the preview. Previewing leaves the open project and sequence alone.
4. **Download film** saves an editable JSON film containing just the new scenes. To reopen it, use **Sequence → Open film** and choose the file. Opening a film replaces the current sequence, so use **Save film** beforehand if you want to keep that sequence.
5. Alternatively, choose **Append to sequence** to put the new scenes after the existing ones. **Undo last append** removes that batch while the sequence is unchanged. After another sequence edit, manage individual scenes with **Remove scene**. Closing the director keeps an appended film.
6. In **Sequence**, select a scene and choose **Edit scene**. Adjust its poses, expressions, prop keys, captions and shots on the usual timeline. Choose **Update scene** to keep the changes. **Play sequence** reviews the whole sequence, including any earlier scenes. **Export video** renders it.

### Write your own film

Turn on **Film mode**. Try this in **Story** and choose **Preview film**.

```text
Scene park
Lead waves while Friend nods
Scene beach
Waiter: Coffee, anyone?
Everyone cheers
```

- Start a new scene with **Scene park**, **Scene restaurant**, **Scene beach**, **Scene home**, **Scene office** or **Scene outside**. “Two friends arrive at a restaurant” creates an exterior entrance and cuts to the restaurant. Each scene starts with fresh positioning and props. The cast keeps its names and appearance. Films use a square stage at 12 timeline fps, with up to 10 scenes and 64 instructions.
- Use **Lead**, **Friend**, **Waiter** or the names in the controls. The third actor enters on the first cue for that role. Put dialogue on a line of its own, with the speaker followed by a colon. Keep each line to 180 characters. Speech uses editable bubbles and approximate mouth keys without synthesising audio.
- Try **wave**, **nod**, **smile**, **laugh**, **cry**, **cheer**, **dance**, **point**, **look surprised**, **look sad**, **wait**, **jump**, **walk left**, **run right** or **check phone**. Combine two different actors’ actions with **while**. Use “everyone laughs” for a group reaction. Shorten or redirect travel if two actors would overlap.
- In the restaurant, try “One orders coffee while the other checks his phone” and “The waiter accidentally spills the coffee”. The cup, phone and coffee spill have editable placement keys. A waiter can spill once per scene.

### Optional local AI planning

With **Film mode** on, enter a longer story and keep exact spoken lines on separate labelled rows. Expand **Local AI · Ollama**, choose **Find local models**, select a local GGUF text model and choose **Plan with Ollama**. Review **Suggested commands** and choose **Preview suggestion**. Edit the commands if the staging needs work. **Use in Story** replaces the source text. Planning sends the role names and story to the local model, without project assets. The director rejects unknown commands and missing or reordered dialogue. **Stop planning** cancels the request.

The offline parser uses the supported phrases above. Ollama can translate broader prose into the same limited set of actions. No model is required for either example. See the local setup instructions below.

## Direct a short scene offline

1. Open **Pose & figures → Scene director**. Keep the coffee shop example or enter “Run right in the park, jump, smile and wave”. Give **Lead** and **Friend** different names and choose a **Pace**.
2. Select **Preview scene**. Read the numbered actions and frame ranges, use **Play preview** or drag the slider. Changing the story, names or pace clears the preview. **Cancel** leaves your current project alone.
3. Choose **Create scene** to open a new project. The generated poses, facial cues, props and shots are ordinary editable tracks. **Undo** returns to the previous project and **Redo** restores the new one.

The director recognises short English commands separated by commas, “and”, “then” or line breaks. It runs locally using rules and authored movements. Unsupported steps stop the preview.

### Phase 8.6 — Animate a script with or without Ollama

Open **Pose & figures → Scene director → Dialogue example**. Choose **Preview scene** to try the following script without a model.

```text
Notice a friend
Lead: Ready for a walk?
Friend: Yes, let’s go!
Wave
```

Use one spoken line per row, starting with **Lead**, **Friend** or the corresponding name from the controls, followed by a colon. Introduce the second speaker with “notice a friend” or “call the waiter” first. Each line can have up to 180 characters. The director adds editable speech bubbles and approximate mouth movements. It creates no voice recording. **Pace** changes the timing. Review the scene, then use **Create scene** and **Undo** as usual.

#### Optional local planning

1. Start Ollama with a locally installed GGUF text model. For offline-only operation, set `OLLAMA_NO_CLOUD=1` before starting Ollama. The editor does not install software or pull models.
2. If the browser blocks requests from a local file, run `python -m http.server 8000 --bind 127.0.0.1` from the editor folder and open [the local editor](http://127.0.0.1:8000/). Stop the server with Ctrl+C when finished. Browser storage is separate for each origin, so save any open work to a project file before switching.
3. Enter a short description in **Story**. Keep any exact dialogue on separate labelled lines. Expand **Local AI · Ollama**, choose **Find local models**, select a **Model** and choose **Plan with Ollama**. **Stop planning** cancels the request. Editing the input discards an outdated suggestion.
4. Check **Suggested commands**. Edit any action, then choose **Preview suggestion** to preview it directly. **Use in Story** replaces the original text with the draft. Choose **Preview scene** after replacing it. Only **Create scene** opens the new project.

The editor contacts only `http://127.0.0.1:11434` for planning. Discovery requests the model list. Planning checks the selected model and sends the story, dialogue and supported command vocabulary. Project files, images and audio stay out of the request. Suggestions are limited to 30 actions and must retain the spoken lines in order. A small model may suggest impossible staging. Edit the suggestion or use the built-in examples and **Preview scene** if planning fails.

### More offline story examples

- For a café scene try “Walk into a coffee shop, sit down, pick up the cup, take a sip, notice a friend and wave”. Asking for a sip includes the walk, seat and pickup. The café uses the Coffee Break chair and hand poses. The friend enters on “notice a friend”.
- In the park try “Walk left, run right, jump, fall and recover”. Keep the lead within the stage. Both settings support wait, nod, smile, laugh and wave.
- Choose **Restaurant example**, then **Preview scene** to stage “A man enters a restaurant, finds an empty table, sits down, calls the waiter, orders coffee and starts reading a newspaper.” The **Friend** field names the waiter. The scene uses the café set and adds a waiter entrance, an editable order caption, a nod, a newspaper attached to the left hand and camera cuts. **Create scene** opens the generated project. The order is captioned without recorded audio.

### Add athletic movements to the current project

Select a standing human actor and a free range. Open **Pose & figures → Text to motion**, enter “Run left, jump right, fall and recover” and choose **Preview motion**. Check the landing with the slider, then choose **Apply motion**. Each move becomes an editable action block. **Undo** removes the whole plan.

Run accepts the same directions and destinations as walk. A jump without a direction lands in place. A fall includes getting up. Try “jump for two seconds” to adjust timing. These movements use a calculated flight arc, weight shifts and joint solving. They do not detect obstacles or simulate collisions. Existing joint limits and locks can restrict the result.

## Design a character

1. Select a human actor. In **Cast**, choose an **Outfit**, then open **Character designer**. Adjust **Height**, **Arm length**, **Leg length** and **Build** in the live preview.
2. Try **Bun** under **Hair**, **Glasses** under **Detail** and **Star** under **Chest design**. Pick **Ink**, **Skin**, **Fabric** and **Trim** colours. Hats and scarves can hide the hair. Fabric colours depend on the outfit.
3. Optionally choose **Import portrait** and select a PNG or WebP of a head. Use a transparent background for best results. The image follows the head and replaces hair, facial animation and lip sync until you choose **Remove portrait**. Combine this with custom outfit artwork in **Cast**. Images are embedded in the project. The editor does not automatically rig a full-body picture.
4. Choose **Apply design** or **Cancel**. The design applies across the actor’s track. Check seated poses and hand contacts after changing limb lengths. **Undo** restores the previous design.
5. Give the variant its own **Character name** and choose **Save to cast**. Select it in **Saved characters** and choose **Add from cast** to reuse its design. The cast library stays in this browser. Save a project file for a portable copy.

## Phase 9.1 — Layered characters and artwork

1. Select a human actor and open **Cast → Character designer**. Enable **Layered character**. Choose **Front**, **Three-quarter** or **Side** under **View**, then try **Face left**. These are actor-wide drawing choices. The same joints continue to drive the hands and feet.
2. Choose **Shape** and **Face shape**. Try **Broad shoulders**, **Jacket**, **Skirt**, **Boots** and **Cap**. Change **Fabric**, **Trim**, **Bottom colour** and **Shoe colour** independently. Toggle **Necklace** or **Earrings**. Use **Apply design** to change the whole track or **Cancel** to discard the draft.
3. To return to the original Cast outfit, reopen the designer, turn off **Layered character** and apply. Download a copy first if you want to keep the layered design and its artwork.

### Rig artwork

1. With **Layered character** on, expand **Rig artwork** and select a local PNG or WebP. A transparent sheet of separated pieces works best. The editor trims transparent margins and scales large sheets to a maximum of 512 pixels on the long edge.
2. Choose **Body part → Right forearm** and drag a rectangle around that piece in the image. Include the elbow at the top and wrist at the bottom. A check appears beside the assigned part. Repeat for the head, torso, upper arms, forearms, thighs and shins. Pieces follow the corresponding bones in previews and exports. The editor uses rectangular crops and does not infer hidden limbs from a flattened picture.
3. Drag again to replace the selected crop, choose **Clear part** to restore the drawn part, or **Remove artwork** to clear all assignments. A replacement sheet starts with no assignments. A head crop takes priority over a portrait and animated facial features. Choose **Apply design** and move a joint to check the result.

### Move characters between projects

**Save to cast** keeps a character in this browser. **Download character** saves the selected human’s name, ink, appearance and embedded artwork in a local JSON template. **Import character** adds a fresh instance at the playhead. It leaves the original actor and animation intact. Choose **Undo** to remove the added instance. Use **Download project** to keep the entire animation.

## Phase 9.2 — Physics

Open **Action library → Physics** at the first frame you want to change. Set **Simulation** and **Frames**, then choose **Preview**. Use **Play preview** or the slider to inspect the result. **Apply** writes editable keys. **Cancel** discards the preview and **Undo** reverses the entire pass. Work on a clear interval, since the simulation replaces motion in that interval. No physics engine runs during playback.

- **Loose props** simulates free stage props together. Start with two phones placed apart on the same horizontal line. Select the one on the left in **Props**. Try **Horizontal speed** 210, **Gravity** 900, **Bounce %** 70 and **Friction %** 15. The selected prop launches to the right. Other free props start at rest. Negative speed launches left. Gravity is in stage units per second squared, speed in stage units per second. **Floor Y** increases downwards. The solver uses equal masses and rectangular bounds, with floor friction and side walls. It skips held items, supported items and furniture. It does not model spin, collisions with actors or furniture surfaces. Choose a range without later placement changes on the simulated objects.
- **Ragdoll fall** uses linked body points, gravity, an initial push and floor contact. Try 36 frames and a horizontal speed of 175. Use a visible standing human with unlocked limbs outside action blocks. Leave enough space for the fall.
- **Plant feet** corrects foot drift near **Floor Y** and shifts the hips over the supporting feet. Use short standing or landing intervals outside action blocks. A lifted foot releases its contact. Check the floor against the soles before applying.
- **Hair and clothing** adds spring motion to a layered actor’s long hair and clothing. Start at the beginning of a moving action and include a few extra settling frames. A still actor will show little change.

## Phase 9.3 — Motion library

1. Select an actor and an empty interval, then open **Action library → Motion library**. Type **Run** in **Search** or browse **Everyday**, **Emotions**, **Sports**, **Interactions**, **Comedy** and **Work**. The **Saved** category appears when project or browser actions are available.
2. Try **Speed** 1.5×, **Intensity %** 80 and **Direction** Left. **Mirror limbs** swaps the limb roles. **Smooth transitions** eases into and out of a movement. Leave space on the stage for travelling actions.
3. Choose **Preview**, then **Play preview** or drag the slider. Changing a setting clears the preview. **Apply** adds a selectable action block. Emotion blocks add a matching expression for their duration where no authored expression is active. Use **Undo** to remove the movement. The existing action track remains available for trimming, moving and reusing clips.
4. For **Handshake**, **High-five**, **Hug** or **Pass prop**, place two actors near each other and choose **Partner**. For a pass, first select the prop in **Props** and choose the actor holding it. **Speed** changes the contact timing. The paired tools solve hand placement and write coordinated keys to both tracks instead of placing a solo block. **Cancel** leaves both actors untouched.

The everyday, sport and work gestures can be performed without objects. They do not insert furniture or attach props. For a real seat or cup, use the existing **Props** controls. Search **Motion library** or **Physics** in **Find tools** to open either panel directly.

## Save a character to cast and reuse it

1. In **Project**, choose **Play phone pickup**, then pause. In **Cast**, the selected character is **Caller**. His classic proportions, tufted hair, green coat and watch are the look used in both demos.
2. Choose **Save to cast**. This saves the selected character’s name, drawing style, proportions, hair, outfit, headscarf, main and trim colours, imported costume artwork and fit, watch and figure color in this browser. Saving again under the same name updates that library entry. Give a variant a different **Character name** to keep both.
3. Choose **Play bus-stop demo** to see the worked example. The caller stands on the right; the curly-haired commuter wears a rust coat. The caller walks in from the right, stops on frame 24, then begins his wave on frame 27. Pause and click **Wave** on the caller’s action track to inspect or retime the gesture.
4. To add another instance yourself, choose **Caller** under **Saved characters** and click **Add from cast**. The editor selects the new actor. Drag the hip to place him. In **Action library**, pick **Wave**, set **Frames** to 28 and choose **Place at playhead**. The new actor starts with a fresh pose and track.
5. Use **Proportions**, **Hair**, **Outfit**, **Main**, **Trim** and **Watch** to edit the selected instance. Hands and attached props follow the chosen limb lengths. Other actors keep their own appearance.

### Dress a character

**Mina’s long hair and dress.** Open **Animation → Cast → Saved characters**, choose **Mina** and click **Add from cast**. The bundled Mina wears a berry dress with a gold sash and floral hem, has long hair, and uses **Mina · warm** for new typed lines. A saved character with the same name takes priority. In **The Funniest Interview**, Mina also wears the new look. Choose **Hair → Curls** and **Outfit → Coat** for her earlier style.

To apply the look to any existing character, choose **Hair → Long** and **Outfit → Dress** independently. Set **Headscarf** to **None** to reveal the hair. **Main** changes the dress and **Trim** changes its neckline, sash, cuffs and hem. Try **Examples → Coffee Break** to see the skirt follow a seated pose while the arms move in front of the hair.

**Saudi jubbah and headscarf.** Open **Animation → Cast → Outfit** and choose **Jubbah** for an ankle-length Saudi thobe. A fresh character starts with a red-and-white shemagh. Under **Headscarf**, select **Red & white shemagh**, **White ghutra** or **None**. Both scarves have a black agal. You can wear either with any outfit. The scarf covers the hair and any Comic hat. Choosing a cap or beanie turns the scarf off. An explicit scarf choice stays with that character when you change outfits.

**Indian kurta with shalwar.** Choose **Kurta & shalwar** for a knee-length tunic and loose trousers. **Main** changes the tunic and sleeves. **Trim** changes the trousers, collar detail and cuffs.

**Pakistani dupatta.** Under **Animation → Cast**, choose **Kurta & shalwar**, then **Headscarf → Pakistani dupatta**. The cloth drapes over the head and shoulders. **Trim** colours the fabric and **Main** colours its border. Select **None** to show the character’s hair again. Use **Save to cast** to reuse the complete outfit. You can also pair the dupatta with **Dress**.

**Japanese kimono.** Select **Men’s kimono** for indigo with a narrow sash and wave border, or **Women’s kimono** for a floral design with a wider obi. **Main** changes the fabric and **Trim** changes the sash and cuffs.

**Chinese hanfu.** Select **Men’s hanfu** for a deep jade robe with a tied belt or **Women’s hanfu** for a pale floral robe with a higher sash. Both have crossed collars, flared sleeves and a pleated skirt. These stylised outfits fit any character. Select **Headscarf → None** if you previously chose a scarf and want to remove it.

Try all six looks in **Examples → Coffee Break**. Pause to change the outfit, then play from the beginning to see the walk, sitting pose and coffee pickup. Give the character a new **Character name** and choose **Save to cast** to reuse the look.

1. Choose **Play phone pickup**, pause on frame **50**, then open **Animation → Cast → Outfit**. Try **Hoodie**, **Suit**, **Jersey**, **Overalls** and **Raincoat**. The outfit applies to the whole scene. The caller keeps the phone at his right ear while his left arm waves.
2. Change **Main** or **Trim**. Each outfit remembers its colours for that character. Choose **Coat** for the original look, or **Stick figure** to go without clothing.
3. For your own design, choose **Import…** and select a PNG or WebP showing the front of the garment from shoulders to hips. Use a transparent background and leave out the head, arms and legs. The editor trims transparent padding, fits the artwork to the torso and stores a PNG up to 512 pixels on its longest side. A full-body photo won’t turn into moving limbs.
4. Adjust **Width**, **Height** and **Up / down**. Set **Sleeves** to **None**, **Short** or **Long**. With sleeves enabled, **Main** colours the sleeves and **Trim** colours the cuffs. The imported print keeps its own colours.
5. Switch away and choose **Custom** to wear it again. **Replace image** changes the artwork and resets the fit. To keep more than one design, give each version a different **Character name** and choose **Save to cast** before replacing the image. In another scene, choose it under **Saved characters** and click **Add from cast**.

**Download project** and **Save film** include imported costume artwork and fit settings. Keep a portable copy if you want to reuse it outside this browser.

The cast library is local to the browser. **Caller** is included on first use. A downloaded project carries the appearance of each actor in its scene. To reuse a character on another device, open that project there, select the actor, and choose **Save to cast**.

## Time a character’s entrance or exit

Pause the scene and seek to the frame where the character should appear. Choose **Add from cast**. The new actor appears from that frame onward. In **Play bus-stop demo**, the caller’s **Stage** row changes to **On stage** on frame 7. His changing poses and hip position carry him in from the right; the stage cue controls visibility.

To make an actor leave, select them, seek to the first frame where they should be absent, then choose **Exit at playhead** in **Cast**. **Enter at playhead** brings the actor back at a later frame. To delay an existing actor’s first appearance, set an exit on frame 1 and an entrance at the desired time.

Click a segment on an actor’s **Stage** row to inspect its start. **Remove stage cue** removes the change at that frame. While an actor is off stage, attached props are hidden with them. A prop released onto the stage stays visible.

## Choose a background

Click **Backgrounds** below the stage and choose a picture. It changes the whole scene and keeps your actors, props, timing and camera moves. **Close** or **Esc** leaves the scene alone. Use **Undo** to go back after a change.

- Outdoors you can choose **Autumn park**, **Sunny park**, **Outside a house**, **Beach**, **Mountain lake**, **City at dusk**, **Park bench** or **Bus stop**.
- Indoors you can choose **Interview studio**, **Living room**, **Kitchen** or **Home office**.
- To use your own artwork, choose **Import background image**. For a plain backdrop, pick a swatch and click **Use colour**. **Clear background** returns to white.

**Try it in The Call.** Choose **Play phone pickup**, pause and press **Home** with the stage focused. Open **Backgrounds** and choose **Home office**. The phone now rests on the desk. Press **Play** to check the pickup and wave. Choose **Park bench** to return outdoors. Furniture belongs to the illustration, so check where your props sit when changing locations. Use **Props → Place on desk** to align a stage prop with the desk, or drag the prop to fine-tune its position.

The location is saved with projects and scene templates. A picture alone does not add demo actors or props. For the complete coffee setup, start from the bus-stop template.

## Turn text into motion

1. Choose **Project → New project** for a blank 12 fps scene, or pause an existing scene and select an actor and a starting frame. Open **Pose & figures → Text to motion**. You can also search for **Text to motion** in **Find tools**.
2. In **Motion commands**, enter **Wave for two seconds, then walk right and nod.** Choose **Preview motion**. The list shows the actor and inclusive frames for each step. Starting on frame 1, the wave covers frames 1–24.
3. Choose **Play preview** for a silent loop. Use **Pause preview** or scrub the slider to inspect the walk and landing. Editing the text clears the preview. Choose **Preview motion** again to check the revised plan.
4. Choose **Apply motion** to add all three blocks to the **Scene timeline**, or **Cancel** to discard the plan. **Undo** reverses the whole command and **Redo** restores it. In **Advanced**, drag a block to move it, drag an edge to change its duration, or choose **Remove selection**. Removing the walk also removes its travel from later poses.

Commands run locally using a short English vocabulary. Steps run in order, starting at the playhead. Separate them with **then**, **and**, a comma or a new line. The last named actor continues until you name someone else.

| Try typing | What happens |
| --- | --- |
| Wave for two seconds, then point for 6 frames | The wave uses the left arm and the point uses the right. Durations accept numbers, decimals in seconds and words from one to ten. |
| Walk left, then wait for a second | The actor travels horizontally and holds the landing. **Walk right** and **walk to the centre** also work. |
| Mina waves for two seconds, then walks to the chair. Jules nods. | In a scene containing Mina, Jules and a chair, Mina approaches the chair before Jules nods. A destination can also be another actor. The walk uses the target’s horizontal position at the start of that step. |
| Perform My gesture for 8 frames | Uses an action named **My gesture** from the **Action library**. Its poses are included in the saved scene. |

If a name is missing or ambiguous, a step crosses a hidden or protected pose, or an action already occupies the requested frames, the editor identifies the step to revise. The scene changes only when you choose **Apply motion**.

## Lock hands and feet or limit a bend

1. In **Pose & figures**, select a human actor. Pause at the frame where a hand or foot touches its target. Open **Joint limits & locks** and check the actor’s name.
2. Choose **Lock left hand**, **Lock right hand**, **Lock left foot** or **Lock right foot**. You can combine all four. Scrub the timeline or move the hip a little. Each lock holds the chosen stage position across that actor’s track, including smooth playback and export.
3. Choose **Limit elbow and knee bends** to cap elbow bends at 150° and knee bends at 145° from straight. When a target is beyond reach, the limb gets as close as its length and limits allow. Move the actor closer to regain contact.
4. Clear a checkbox to reveal the underlying motion again. **Undo** and **Redo** work on each change. Projects save these settings per actor. Cycling, climbing and lion poses use their own rigs.

For a single hip drag, use **Pin left foot** or **Pin right foot**. To keep a hand still for a whole scene, use a lock.

## Capture movement from a local video

1. Open the extracted folder’s `index.html` in a current browser with WebGL and WebAssembly SIMD. Keep `models/mediapipe` beside the other project assets. The bundled MediaPipe Pose Landmarker Lite runs locally, including on first use. Your video stays on the device.
2. Select a human actor in **Pose & figures** and seek to the first destination frame. Use **Advanced → Scene timeline → Clear range** to let the video extend the track, or set **In** and **Out** to bound the edit. A marked range takes priority over the playhead.
3. Choose **Video to keyframes → Local video**. Try a short MP4 or WebM with one person facing the camera, visible from head to feet. Choose **Analyse video**. Capture starts at the beginning of the file and samples at the project frame rate. The first detected hip position anchors the movement to the actor. Camera movement can also move the actor.
4. Use **Play preview**, **Show original**, **Previous key** and **Next key** to compare the result. Try **Light**, **Balanced** or **Strong** under **Smoothing**. The shift figure compares smoothed joints with the raw capture. If a limb is obscured, the editor keeps its existing angles and flags the frame in the count. Missing torso detections, action blocks, hidden frames, cutaways, cycling and climbing are skipped.
5. Choose **Apply keyframes** to replace captured body poses and their keys, or **Cancel** to discard the preview. The clip’s audio and video are excluded from the project. Existing dialogue, captions, props and other actors stay on their own tracks. Edit the result with stage handles and **Pose timing**, or choose **Undo** to reverse the import in one step.

## Pose and reuse movement

**Choose a direction.** Select the actor, pause on the frame where the turn should happen, and open **Pose & figures → Facing**. Choose **Front**, **Right** or **Left**. The change holds until the next turn. It keeps the same hand on any held object. Set the direction before generating a sit or sip so the knees and the cup movement match the view. **Facing** changes which way the actor looks. The walking destination determines which way the actor travels.

Select a character, then drag its hip to move the body or its hand or foot to bend the limb. Use **Pin left foot** or **Pin right foot** while moving the hip to keep a foot planted within reach. The **Onion** control shows adjacent poses while you edit. The stage and exported frames show the feet without hatch marks underneath.

For a precise hand adjustment, pause *The Call* on frame 25 and set **Stage view** below the canvas to **2×** or **4×**. Choose **Pan view**, drag the view until you see the hand, then choose **Resume posing** and drag the joint. Choose **Fit** to see the whole stage again. This magnification affects only the editing view.

**Copy a pose or a scene frame.** Below the thumbnails, **Copy scope → Selected actor** gives you **Copy pose** and **Paste pose**. You can select another actor before pasting. For a two-person composition, choose **All actors + camera**, click **Copy scene frame**, seek to the destination and click **Paste scene frame**. This applies each actor’s body pose, on-stage visibility and the camera framing at that one frame in the same cast. Dialogue, face cues, props, and timed titles still play on their own tracks. Use **Undo** to restore the previous composition.

**Time a gesture.** In **New project**, the character starts standing with both arms relaxed. Click **Duplicate**, choose **Point** in **Pose & figures**, then click **Prev**. Open **Pose timing** below the frame buttons. Drag **Next pose at frame** to **13**, choose **Ease**, and click **Apply timing**. At 12 fps the character takes one second to point. Try **Hold** for a sudden point on frame 13, or **Linear** for a steady movement. You can adjust the slider one frame at a time with the arrow keys.

To use your own poses, pause on each endpoint and check **Key pose at playhead**. Seek to the first pose or any frame between them to edit that transition. Applying timing redraws the selected actor’s body movement across that span. Moving the endpoint earlier holds the arriving pose until its former frame. Later marked poses, spoken lines, mouth shapes and caption times stay in place. Action blocks continue to control the body during their own intervals.

To inspect a movement, open **Play phone pickup**, pause on frame 34, and choose **Pose & figures → Motion path → Right hand**. Solid orange traces earlier positions and dashed blue shows upcoming positions. Each dot is one frame: wider gaps mean faster movement, while a held pose stacks dots in one place. Use **Frames each side** to inspect 6, 12 or 24 frames in each direction. Step with the arrow keys on the stage or drag the hand to see the path update. The guide follows the selected actor and stops at shot cuts and off-stage gaps. It appears only on the paused editing stage.

In **Action library**, choose an action, set its length in frames and choose **Place at playhead**, or drag the button onto a character's track. Slide an action block to retime it. Drag an edge to stretch or compress its motion. To save a custom gesture, seek to its first frame, enter its frame count and name, and choose **Save range from playhead**.

**Wave while holding the phone.** Choose **Play phone pickup**, pause, and click **Caller hello** on the caller’s action track. Open **Action library**. The block uses **Apply to → Left arm** with **Blend edges** checked. Click **Loop selection** to watch frames **41–59**. The caller lifts his left hand from his hip, waves, and rests it back on his hip while his right hand keeps the phone at his ear. Pause on frame 41 and toggle **Blend edges** to compare the starting poses.

**Blend edges** eases a selected action in and out over up to three frame intervals at each end. The middle plays at full strength. Repeat blocks blend only at the beginning and end of the entire block. One- and two-frame blocks keep their authored poses. New actions start with blending off.

For your own gesture, place an action, then choose **Left arm** or **Right arm** under **Apply to**. The block uses the matching arm from the saved movement, including its wrist turn if recorded. The shoulder follows the actor’s underlying pose. **Whole body** is the default for new blocks and older projects. Changing **Apply to** affects just the selected block.

To keep the original pace when placing an action, turn on **Repeat motion**. In **Play bus-stop demo**, pause, select **Caller**, and seek to frame 55, just after his first wave. Choose **Wave**, set **Frames** to **56**, enable **Repeat motion**, and click **Place at playhead**. Click **Loop selection** to rehearse the block. You’ll see two 28-frame waves, with the caller’s dialogue still at its original time.

A repeating block has a ↻ beside its name. Drag its right edge to shorten the last cycle or add more movement within the timeline. **Walk** repeats its eight-frame stride and travels forward on every pass. **Mirror** reverses its direction. For a custom action, each pass carries forward the change in hip position from its first pose to its last. Turn **Repeat motion** off to stretch a newly placed action once across the whole block.

**Carry a gesture into another short.** In the bus-stop demo, select **Caller**, pause on frame 27, and set **Frames** to **28**. Name the range **Caller hello**, choose **Save range from playhead**, then **Keep for other projects**. Open **Play phone pickup**, pause, and seek to frame **89**, after the phone is back on the bench. Choose **Caller hello** under **Browser library** in the same Action menu. Set **Frames** to **28** and choose **Place at playhead**. The wave ends on frame 116 in the final wide shot. Placing the gesture also adds a copy to the destination project, so **Download project** carries it to another device. To tidy the shared list, select its browser entry and choose **Remove from browser library**. Placed gestures and project copies stay available.

## Face style and conversation reactions

In **Animation → Face**, choose **Original** for the earlier face, **Expressive** for stronger brows and cheek details, or **Comic** for large eyes, a mouth with teeth and tongue, and extra head and hand controls. **Cast → Drawing style** still offers **Original**, **Classic**, **Modern** and **Cartoon** independently. The preset pictures update when you change styles. The setting applies to the selected character for the entire scene. It leaves the body, outfit, existing cues and timing alone. **Save to cast** remembers the choice. Earlier projects and new blank scenes default to **Original**.

A **Reaction** adds a short gesture at the playhead. All three face styles can use it. Choose **Listen** for a lean and nod, **Hesitate** for a glance away, **Emphasise** for a forward accent or **Chuckle** for a small laugh.

### Cartoon acting and partner reactions

- **Soft laugh** starts with a smile and a small shoulder movement. The partner answers about 0.7 seconds later with a shorter nod. To try it in your own scene, select a character, go to **Animation → Face**, choose **Reaction → Soft laugh**, select a **Partner** and click **Add reaction**. The gesture is silent on its own. Open the interview from **Examples** for the new silent exchange. Your own saved copies retain their previous performance.
- **Big laugh** starts with a breath, a backward lean and several smaller bounces. **Lean back** shifts the torso more gently. **Shock** gives a fast recoil, **Embarrassed** lowers the eyes, **Disbelief** shakes the head and **Sarcasm** rolls the eyes. Comic faces also blush during embarrassment and laughter.
- **Point** raises a free arm, favouring the facing direction. A hand holding a prop during the gesture is skipped. With **Comic**, leave the hand on **Auto** for the pointing finger. Other reactions keep wrist positions fixed. The seated kicks and notebook motion in the interview are editable poses specific to the demo.
- Try a pair in a blank scene. Add **Mina** and **Jules** from **Cast → Saved characters** using **Add from cast** for each. Select Mina at frame **1**. Open **Animation → Face**, choose **Reaction → Big laugh**, **Partner → Jules**, then **Add reaction**. Jules follows about 0.86 seconds later. With **Point**, the partner responds with **Shock** after about 0.38 seconds. Choose **Solo** for one actor. **Partner** appears only when another actor is available and resets to **Solo** after use.
- Each response is a separate cue on the partner’s **Face** row. Move or remove either cue independently. One **Undo** reverses the pair immediately after adding it. If the partner already has a reaction in that interval, choose a different time or **Solo**. Reactions alone are silent.

1. In **Play Two Strangers, One Bench**, pause on frame **38** with Samir selected. Set **Reaction** to **Chuckle** and press **Add reaction**. Play or scrub forward to see him return to his previous expression. Use **Undo** to restore the opening.
2. For a conversation, put **Listen** on the other character just after the speaker starts. Leave a short beat before the reply. In the example, the mouth openings and the silence between syllables are hand-timed to the captions. No voice recording is included.
3. Pause during a gesture to see its name under **Reaction**. Click the reaction on the character’s **Face** row to select its start. Drag it or use the arrow keys to retime it. Adding a reaction on that same frame replaces the reaction. Starting another one early interrupts the first. **Remove face cue** removes everything on the selected cue, including any expression, gaze or blink sharing that frame.

## Animate facial expressions

Select a character, pause at the frame you want, and open **Animation → Face**. The head remains draggable while its red handle is hidden for a clearer view. Each change belongs to the selected character.

1. Try **Play phone pickup**, pause and go to frame **47**. Choose **Happy**, then set **Intensity** to **75%**, **Mouth opening** to **35%** and **Frown / smile** to **85%**. Move the last slider left for a frown. Intensity scales the whole expression.
2. Go to frame **56** and choose **Sad**. Step back a few frames to see the transition. **Ease in** blends toward the selected expression over roughly a quarter second, reaching it on the marked frame. Turn it off on that cue for an instant change. The expression holds until the next one.
3. Try **Neutral**, **Angry**, **Surprised**, **Nervous**, **Thinking** or **Laughing**. Clicking a preset replaces the expression settings on that frame. **Neutral** returns to a relaxed face. **Remove face cue** deletes the changes at that frame and reveals the previous expression.
4. Open **Fine-tune** to adjust **Eye opening**, **Head tilt**, the gaze sliders and **Brows**. **Automatic** uses the expression’s brows. Choosing another preset keeps the gaze target and resets the brows to **Automatic**.
5. Use **Add blink** or **Add nod** for a timed reaction. Both can share an expression cue. **Auto blink** and **Subtle gaze** apply to the selected character throughout the scene. They repeat at the same frames on playback and export.

**Mouth opening** controls the resting mouth. During dialogue, baked lip-sync and manual **Mouth at playhead** corrections control the opening while the expression shapes the lips. A closed-mouth correction can still smile or frown. Choose **Clear lip-sync** to clear the selected actor’s frame-based mouth values. Dialogue corrections have their own **Reset this frame** control.

### Direct a glance, a brow reaction or a blink

In **Play phone pickup**, pause and step through the first second. The ring begins on frame 4. On frame 6 the caller looks down and right toward the bench and raises his brows. His hand starts moving on frame 12. During the call he blinks, then raises one brow.

1. Select the character and seek to the frame where the reaction should begin.
2. Under **Face → Fine-tune**, move **Gaze left / right** or **Gaze up / down**, or choose a **Brows** expression. Moving the second slider right aims the pupils down. Each change sets a cue at the playhead. The gaze and brows hold until the next look cue.
3. Choose **Add blink** for a brief close-and-open motion. A blink can share a frame with a gaze or brow change. Mouth animation and lip-sync have their own controls.
4. Click a cue on the character’s **Face** row to inspect it. Drag the cue, or focus it and use the arrow keys, to move it between neighbouring cues. In the demo, try moving the frame 6 cue to frame 9, then play from the beginning to see how a later glance changes the reaction.
5. To clear the changes on one frame, select its cue and choose **Remove face cue**. **Undo** restores it.

## Audio and Voice Studio (Phase 9.5)

### Try expressive speech and edit the waveform

1. Open **Examples → Two Strangers, One Bench**, pause at frame **1** and open **Sound & text → Dialogue & voice recording**. Leave **Local voices only** checked. Choose **Samir** as **Speaker**, **American English** as **Language** and **Mina · warm** as **Voice**.
2. Set **Delivery** to **Auto**, enable **Phoneme lip-sync** and enter “Mum, move over!” in **Dialogue text**. Choose **Preview voice** to hear the delivery, then **Add spoken line**. Each speaker keeps their own voice and language. Delivery and lip-sync settings apply to newly typed lines. Existing clips keep their sound.
3. Drag across the selected line’s waveform in either direction. The highlighted area is the part to keep. Choose **Full recording** to reset the selection, set **First** to **3**, and set **Volume** to **75%**. Choose **Listen**, then **Apply trim & volume**. The clip stays at frame 1. **Undo** restores the original trim and volume.
4. Scrub the line to check the lips. **Phoneme lip-sync** estimates closed, rounded, wide and narrower mouth shapes from the speech engine’s phonemes and audible sections. Timing is approximate. Use **Mouth at playhead** for corrections and **Reset this frame** to return to automatic timing. Recorded and imported lines keep their loudness-based lip-sync.

**Neutral** preserves the original speech speed and pitch. **Auto** uses the actor’s expression at the start of the line, then falls back to simple English wording and punctuation cues. It adjusts pitch and speed together. Choose **Happy**, **Sad**, **Angry**, **Surprised** or **Nervous** to override it.

### Mix music and sound effects

Switch to **Advanced** to see both mixing panels.

Under **Sound & text → Voice & lip-sync**, choose **Load music (optional)** and set **Music vol**. Enable **Duck music during dialogue** and set **Keep** to **25%** to play music at a quarter of that volume during unmuted character lines. Music fades down over 80 ms and returns over 240 ms. Nearby and overlapping lines share a fade. The main voice track and effects do not trigger it. This scene setting is off by default and applies to playback and export.

At an empty point on the **Sound effects** row, open **Sound effects** and choose **Footsteps**, **Door knock**, **Whoosh**, **Cup clink** or **Chime** under **Sound**. Use **Preview sound** and **Add at playhead**. These sounds are synthesized locally. Save and reopen the project to keep your mix, recordings and mouth timing.

## Type a line and choose a voice

For English dialogue, **Auto** uses American English. Select **British English** explicitly for a British delivery. Mina and Hana use the Emma and Isabella voices for British English. Samir and Osaka use George and Fable. Changing **Language** or **Voice** applies to new lines for the selected speaker. Existing recordings keep their original sound.

1. Open **Examples → Two Strangers, One Bench** and pause. The characters are **Samir** in the jubbah and **Osaka** in the kurta. Existing saved projects keep their original names.
2. Go to an empty point on the speaker’s dialogue row. Try frame **1** for Samir. In **Sound & text → Dialogue & voice recording**, choose **Speaker**, **Language** and **Voice**. The female presets are **Mina · warm** and **Hana · bright**. The male presets are **Samir · warm** and **Osaka · bright**. All four work with any character. **Save to cast** keeps the language and voice.
3. Enter up to 180 characters in **Dialogue text**. Try “Good morning, Osaka!” or “مرحبا يا صديقي”. **Auto** detects English, Arabic, common Urdu spellings, Hindi in Devanagari, Japanese kana and Chinese characters. For Japanese written solely in kanji, such as 東京駅, choose **Japanese · 日本語** explicitly. **Auto** reads shared Han characters as Mandarin. Use **Mandarin · 中文** for Mandarin and type one language per clip. The two spellings “Assalamu Alaikum” and “Wa Alaikum Salam” also use Arabic pronunciation. For other Arabic lines use Arabic script, with vowel marks where useful.
4. Click **Preview voice** to listen, then **Add spoken line** to place that same sound with lip-sync at the playhead. Try Osaka at frame **83** with “Hello, Samir.” Changing **Voice** affects future lines. An occupied range stays untouched.
5. Select the new clip to trim or adjust its volume. Enable **Show dialogue subtitles** for the typed text. Save and reopen the project, or export a video with sound. The generated recordings are embedded in the project, so playback and export work without the speech engine.

**Try Urdu and Hindi.** Open a fresh copy of **Two Strangers, One Bench**. Pause, select an empty frame for each line and try these examples under **Sound & text → Dialogue & voice recording**. Choose **Preview voice** to check each line, then **Add spoken line**. Select **Show dialogue subtitles** to see both scripts during playback.

| Frame | Speaker | Language | Voice | Dialogue text |
|---|---|---|---|---|
| 21 | Samir | Urdu · اردو | Samir · warm | آپ کیسے ہیں؟ |
| 79 | Osaka | Urdu · اردو | Mina · warm | میں ٹھیک ہوں، شکریہ۔ |
| 126 | Samir | Hindi · हिन्दी | Samir · warm | आज मौसम अच्छा है। |
| 181 | Osaka | Hindi · हिन्दी | Mina · warm | हाँ, बहुत अच्छा है। |

**Try the alternate ending.** Save [Samir and Mina – Shall we go](https://raw.githubusercontent.com/msherazabc-bot/stickman-animator/main/media/shall-we-go.json) as a JSON file. If your browser shows the text, use **Save page as**. Choose **Project → Open project** and select that file. Samir asks “तो चलें?” (Shall we go?) at frame **229**. Mina nods and smiles. Select Mina’s **Face** row at frame **250** to inspect the **Listen** reaction. The two recorded laughter effects stay available in the sound menu. The original bench example keeps its own ending.

Select **Urdu · اردو** explicitly for short shared words such as “سلام” that **Auto** may read as Arabic. Type Urdu in Urdu script and Hindi in Devanagari. Romanised text is read as English in **Auto**. Preview proper names before export.

**Try two female voices.** Start a fresh copy of the bench example. At frame **1**, choose Samir as **Speaker**, leave **Language** on **Auto**, select **Mina · warm**, and type “こんにちは、元気ですか？” (Hello, how are you?). Preview and add the line. At frame **81**, choose Osaka, select **Hana · bright**, and type “我很好，谢谢你！” (I’m well, thank you!). Preview and add it. Turn on **Show dialogue subtitles** and play from the start. Preview names and uncommon readings before exporting. If a Japanese name is misread, try typing it in kana.

Generation runs in the browser. **Local voices only** starts checked and applies to typed and scripted speech. Open the editor from disk or localhost with the supplied `voice-packs` folder beside `index.html`, or use previously cached voices. A missing file stops synthesis without a remote request. You can also use **Record voice** or **Import line at playhead**.

Clearing **Local voices only** allows the original download fallback. First use may download about 100–130 MB from jsDelivr and Hugging Face. Hindi, Japanese and Mandarin share a speech model. Switching languages or voice families can load another model or dictionary. Browser storage may cache these files. Your text stays on your device.

The male Arabic presets use the same [Kareem model](https://huggingface.co/rhasspy/piper-voices/tree/main/ar/ar_JO/kareem/medium) as the bench greetings at two pitches and speeds. The two female Arabic presets use the [Emirati female model](https://huggingface.co/vadimbelsky/arabic-emirati-female-piper) with different pitch and pace. American English uses four speakers from [LibriTTS-R](https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_US/libritts_r/medium), based on the [LibriTTS-R corpus](https://www.openslr.org/141/) by Koizumi and colleagues ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). The example’s pre-recorded English lines keep their original Windows voices. Synthesis uses [eSpeak NG](https://github.com/echogarden-project/espeak-ng-emscripten) and [ONNX Runtime Web](https://github.com/microsoft/onnxruntime).

Urdu uses [Fasih](https://huggingface.co/rhasspy/piper-voices/tree/main/ur/ur_PK/fasih/medium) for the two male presets and [Aegis](https://huggingface.co/rhasspy/piper-voices/tree/main/ur/ur_PK/aegis_female/medium) for the two female presets. Each pair varies the pace and pitch. Hindi uses four distinct voices from [Kokoro](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) with Hindi pronunciation from eSpeak NG.

Japanese and Mandarin use [Kokoro](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) with [Kuromoji](https://github.com/takuyaa/kuromoji.js) for Japanese readings and [pinyin-pro](https://github.com/zh-lx/pinyin-pro) for Mandarin tones. The Japanese male presets share one base voice. Each language uses its own speakers, so the same preset can sound different across languages.

## Record and edit a line

In **Beginner** or **Advanced**, pause where you want speech to begin. Click the red microphone **Record voice** beside **Stop** in the top toolbar. Choose **Speaker** and check the frame number. Opening this window does not turn on the microphone. If the speaker already has a line there, choose a different character or move to an empty frame.

You can also open **Sound & text → Dialogue & voice recording** in either mode. Use **Dialogue text** for optional dialogue text, then click **Record voice**. This panel also contains the import, trim and volume controls.

1. Choose **Start recording** and allow microphone access. Choose **Stop recording** when finished. Recording stops automatically after 60 seconds. Listen to the preview and select **Use take** to place the line with automatic lip-sync. **Cancel** discards the take. Recording stays in the browser and the project includes accepted takes.
2. If the microphone is unavailable, use **Import line at playhead** and **Bake line lip-sync**. A browser with Web Audio is required for scenes with sound. Try Edge or Chrome if an audio example will not open.
3. Select a **Dialogue** block. **First** and **Last** are inclusive frame numbers inside the source recording. **Volume** ranges from 0% to 150%. Use **Listen** to check the selection and **Apply trim & volume** to commit it. The line keeps its position on the timeline. Expand the range to restore trimmed speech or use **Undo**. A trim cannot overlap the next line for that speaker.
4. To try it, open **The Funniest Interview** and select Mina’s first line. Set **First** to 3, **Last** to 19 and **Volume** to 68%. Apply, save and reopen the copy to check the result. Reopen **Examples** for the unedited performance.

## Time a conversation

Open **Play bus-stop demo** and choose **Loop range** to rehearse the exchange after the bus passes. The caller asks “Was that our bus?” on frame 64. The commuter answers “Yep” on frame 82. Pause and drag the middle of **Yep.** on **Commuter · Dialogue** six frames to the right, to frame 88. For a precise nudge, focus the dialogue block and press an arrow key once per frame. Loop again to hear the longer pause. The baked mouth movement travels with the recording.

**Correct a single mouth pose.** Select **Yep.**, let its audition finish, and seek to a frame inside the line. Open **Dialogue** and set **Mouth at playhead** to zero to close the mouth. The correction follows that instant in the recording when you move or trim the line, and survives **Bake line lip-sync**. Choose **Reset this frame** to restore the baked mouth opening. Away from the selected line, the slider returns to **Voice & lip-sync**. If a line is active for the current actor, its name appears beside the slider. Otherwise the slider edits the actor’s pose.

To make your own exchange:

1. Pause at the first frame of a line. In **Dialogue**, choose the **Speaker**, type optional **Dialogue text**, then choose **Import line at playhead** and select the recording.
2. Click **Bake line lip-sync** to generate mouth openings for that speaker from the volume of this recording. The line overrides the speaker’s posed mouth only during its own frames.
3. Click a dialogue block to audition it. Drag its middle to move it or its edges to trim. Each speaker has a separate row. Different speakers can talk over each other.
4. To correct the speaker, select the block, choose another **Speaker**, then click **Assign selected line to speaker**. To delete the line, choose **Remove selection**.

Project downloads include the recordings and baked mouth timing. Full-scene and rehearsal-range WebMs mix dialogue with voice, music and sound effects.

## Subtitle a conversation

Choose **Play bus-stop demo** to see the caller’s question and the commuter’s reply with their speaker names. Under **Captions & text**, **Show dialogue subtitles** displays captions in preview and rendered video. **Include speaker names** applies to both the picture and SRT file.

Click a dialogue block, edit **Selected line subtitle**, then press Tab to apply. Dialogue subtitles use the words you enter; the editor does not transcribe audio. Clear the text to omit that line. Moving or trimming a block updates the caption times. When two speakers overlap, both lines appear together.

For an editable subtitle file, choose **Full scene** under **SRT timing** and click **Export dialogue SRT**. To match **Export range WebM**, choose **Rehearsal range** instead. Range subtitles are clipped to the mark and timed from the excerpt’s first frame. Turn off **Show dialogue subtitles** before exporting your video if you plan to add the SRT as a switchable track in another editor.

## Add voice and captions

### Comic storytelling

**Try the interview.** Pause **Play The Funniest Interview** and open **Captions & text**. Frame numbers below start at 1 and include both endpoints.

1. Under **Timed phrases**, select **Interrupting.** from **Phrase**. The playhead jumps to frame **168**. **Display → Animated bubble** and **Speaker → Jules** are already set. Change **Text** to “Wait!”, choose **Mina**, then click **Update phrase**. The tail switches sides. This changes the lettering only. Use **Undo** to restore the line.
2. For another line, choose **New phrase**, enter the text, select **Animated bubble** and a speaker, then set **Start frame** and **End frame**. Try frames **115–128** for “Really?” from Mina. Click **Add phrase**. Use a free span on the **Phrases** row. Drag the block to move it, or trim an edge. **Caption box** and **Plain** keep the earlier lower captions. **Set caption** still edits a single frame.
3. Under **Stage titles**, choose **The Funniest Interview** and compare **Style → Banner** with **Plain** using **Update title**. Choose **…** and change its text to try a different **Reaction text** effect. For a new one, choose **New title**, set **Text**, **Style**, **From frame**, **Through frame** and **Size**, then **Add title**. The new comic styles start centred. Drag a title on the paused stage with **Stage titles** open to place it. Banners sit in front. Reaction text appears behind the characters so faces stay visible.
4. Below the stage, open **Backgrounds → Background blur**. Choose **Off**, **Soft**, **Medium** or **Strong**. The setting applies immediately to the whole scene. **Soft** is the interview default. Actors, furniture props, lettering and the notebook stay sharp. Scene templates retain this setting.

Bubbles pop in, track their speaker through camera moves and move below the faces when there is too little room above. If the speaker leaves the shot the text stays visible without a tail. Use short phrases for easy reading. The effects use the same timing in playback, Sequence and video export. Changes to bubble text or timing leave the separate **Dialogue** clips and lip-sync in place.

**Place a title.** The bus-stop demo opens with “Route 18 · 8:05 AM” on frames 1–18. Pause and open **Captions & text → Stage titles**. Pick that title to jump to its first frame, then drag the lettering on the stage. To make another, choose **New title**, enter its text, first and last frame, and size, then choose **Add title**. Both endpoints are included. Select an existing title to **Update title** or **Remove title**. Titles stay in screen space during a camera move and can appear above dialogue subtitles.

Load a voice recording, select the speaking character, then choose **Bake lip-sync from voice**. The mouth opening follows loudness. Use **Mouth at playhead** to correct a frame. Load music separately and set **Music vol** for the background level.

Paste the narration script and choose **Word-timed captions from voice** for a first timing pass. The editor divides the recording among the words. Click a phrase on the timeline to listen, then move or trim it against the waveform to match the delivery.

## Attach and release props

In **Props**, add a phone, cup or envelope, or import a transparent PNG. Pause and drag the visible part of a stage prop to place it. Releasing the pointer sets its position at the playhead. The position holds until the next attachment key. Click a prop to select it, or use **Stage X**, **Stage Y** and **Set attachment key** for precise placement. **Undo** reverses one drag. A hand-held prop follows the hand; select **Stage** and set a key to release it before dragging it independently.

**Try the pickup.** Open **Play phone pickup**, pause, and press **Home** with the stage focused. The phone starts near the left end of the bench seat. The caller’s right arm hangs on the right side of the screen and his left hand rests on his hip. Drag the phone a little to the left along the seat, staying within the caller’s reach. This demo adjusts his reaching arm to meet the new grip on frame **25**. During **Caller hello** on frames **41–59**, his left hand waves while the phone stays beside his right ear. Pause on frame **50** and drag the hand at the phone a few pixels. The elbow keeps its bend as you move the hand. Choose **Undo** to restore the pose. The later release has its own bench position. Scrub back to frame 1 to adjust the starting placement again.

At pickup, select the actor and prop, choose the left or right hand, and set another key. **Grip X** and **Grip Y** specify the point on the object that meets the hand, relative to its centre. Angle is in degrees and Scale 1 is the original size.

### Furniture library

1. Choose **New project** and select **Backgrounds → Home office**. Pause on frame **1**.
2. Open **Props → Library**. In the **Furniture** group choose **Chair** and click **Add prop**. Repeat with **Desk**. The movable desk replaces the illustrated one while on stage. **Table**, **Sofa** and **Bed** are also available.
3. Choose **Coffee cup** in **Library**, click **Add prop**, then **Place on desk**. Drag the desk by its drawers. The cup moves with it. Click **Undo** to return both to their starting positions.
4. With **Coffee cup** selected under **Prop**, choose **Selected actor · right hand** under **Attach to** and click **Pick up**. Click **Stop**, then **Play**. The cup leaves the desk on the lift and stays upright.

Drag furniture on the stage or select it under **Prop**, edit **Stage X**, **Stage Y** or **Scale**, and click **Set position**. A position starts at the playhead. Furniture sits behind the characters. **Remove prop** removes the selected piece. In Home office, removing the last movable desk reveals the original desk.

**Place on desk** and **Place on table** link the object to that piece of furniture. If several surfaces are available, choose one under **Surface** first. Drag the object itself to unlink it. Arrange the furniture before creating the pickup. Moving the desk later moves the resting cup, but the recorded arm movement keeps its original target.

### Face the desk, sit down and drink coffee

1. Start a **New project** at 12 fps and choose **Backgrounds → Home office**. In **Pose & figures**, set **Facing** to **Right**. For a walk to the right, choose **Cast → Outfit → Hoodie** and drag the figure by the hip near the left edge, to the left of where the chair will go.
2. On frame **1**, open **Props → Library**. Choose **Chair** and click **Add prop**. Repeat for **Desk** and **Coffee cup**. Click **Place on desk**.
3. In the **Prop** dropdown select **Chair**, then click **Sit down**. The character walks right to the chair, bends both knees and sits facing the desk. Leave the playhead on the seated pose.
4. Select **Coffee cup** under **Prop**. Choose **Selected actor · right hand** under **Attach to** and click **Pick up**. The right hand takes the handle and lifts the cup upright while the character stays seated.
5. At the end of the lift, keep **Coffee cup** selected and click **Drink**. The character brings the rim to his lips, tips the cup, takes a sip and lowers it back to the original hold. Click **Stop**, then **Play** to watch from frame 1.
6. To get up, pause after the sip, select **Chair** again and choose **Stand up**. The character can keep holding the cup. **Undo** reverses each action separately.

**Timing.** The walk depends on the starting position. In the longer preview the character sits on frame **30**, takes the handle on **36**, finishes lifting on **45**, tips the cup on **58** and returns it upright on **71**. If you leave the character in the default position, the corresponding frames are **21**, **27**, **36**, **49** and **62**.

**Drink** appears when the selected actor holds the selected **Coffee cup** in either hand. Start on a steady hold with room before the next movement or attachment change. The action takes 26 frames at 12 fps. Click **Drink** again at the end for a second sip. Changing the direction later does not recalculate an existing sip.

**Sit down** also works with **Two-seat bench** and **Sofa** from the furniture library. Select a visible actor and an unoccupied seat. Arrange the furniture before sitting, since the generated poses keep their positions if you move the seat later. If a prop is out of seated reach, move it closer or choose **Stand up** before using **Pick up**. The actor stays seated until you change the pose or stand up.

### Smart props in the Home office

1. Choose **New project**. On frame **1**, open **Backgrounds** below the stage and select **Home office**.
2. In **Props → Library**, choose **Coffee cup** and click **Add prop**. Click **Place on desk**. The cup rests upright with the handle on the right.
3. Under **Attach to**, choose **Selected actor · right hand** and click **Pick up**. At 12 fps the hand takes the handle on frame **7** and finishes lifting on frame **16**. The cup stays upright.
4. Click **Stop** to return to frame 1, then **Play** to review. **Undo** reverses the pickup separately from the placement.

The placement button appears for a stage prop while paused. It follows the background. Try **Place on counter** in **Kitchen**, **Place on bench** in **Park bench**, or **Place on shelf** in **Bus stop** when the shelf is visible. Placement uses the current **Scale** and grip, lays phones flat and avoids other stage props. If there’s no room, reduce **Scale** or move another prop. Placement on illustrated scenery is saved at the playhead and stays fixed when you switch backgrounds. Click the new placement button to realign it.

### Pick up a prop automatically

1. In **Project → Project library → Scene templates**, choose **Bus stop** and click **New from template**. Start on frame **1** with **Commuter** selected.
2. Open **Props**, select **Coffee cup** and click **Pick up**. The right hand is the default. The cup uses its handle grip and **Lock prop angle** turns on automatically.
3. The playhead lands on frame **34**. Return to frame **1** and play. The commuter takes four steps, stops on frame **19**, grabs the handle on frame **25** and raises the cup upright by frame **34**. He holds it until you change his pose or release the cup.

**Pick up** appears for a stage prop and a visible actor. To use the other hand, choose **Selected actor · left hand** under **Attach to** before clicking **Pick up**. You can adjust **Grip X** and **Grip Y** for a custom grip. For other props, select a hand and tick **Lock prop angle** to hold the starting angle during the lift.

Start in a clear stretch of the actor’s track. The walk and lift create editable poses and an attachment key. **Undo** reverses the whole pickup in one step. If the prop is too high or low, drag it closer to shoulder height and try again. **Save new copy** keeps the animation in the Project library for later.

### Pose a pickup by hand

**Match a hand to the grip.** Pause on the pickup frame with the prop on the stage. In **Props**, choose the actor’s hand under **Attach to**. Set **Grip X** and **Grip Y** if needed, then click **Match hand to prop**. This poses the selected arm. Check the contact and click **Set attachment key** to make the prop follow that hand. If the grip is outside the arm’s reach, move the actor or prop closer and try again. Newly added coffee cups use the outer edge of the handle as their grip (X **24**, Y **−3**).

**Lock prop angle** appears when you choose a hand under **Attach to**. Tick it, set **Angle °** to **0** for a level cup or enter any tilt, then click **Set attachment key**. The grip follows the hand while the prop holds that angle until the next attachment key. To let the wrist turn the prop again, clear the checkbox and set a key at that frame. **The Call** uses this free rotation to turn the phone from the bench to the caller’s ear.

**Try the coffee pickup.** Choose **Play bus-stop demo**. The commuter walks to the shelf, checks his watch, takes the handle with his right hand on frame **51**, lifts the cup upright by frame **59**, and sets it back on the shelf before releasing it on frame **68**. To try the control yourself, pause on frame 51, select **Commuter** and **Coffee cup**, and click **Remove key**. Choose **Selected actor · right hand**, click **Match hand to prop**, tick **Lock prop angle**, leave **Angle °** at **0**, then click **Set attachment key**. Scrub from frame 50 through 68 to review the contact, lift and release.

At release, pause on the desired frame, choose **Stage**, then set the key. The panel starts with the prop's current position and angle. Click a segment on the prop's timeline row to inspect its attachment.

## Animate two characters together

Open **Pose & figures → Interactions** on a frame where both actors are on stage. Select the first actor in **Pose & figures** and the second under **With**. The editor uses the hands facing each other for a greeting. A pass starts with the hand already holding the prop.

**Pass the coffee cup in Right on Time**

1. Choose **Play bus-stop demo**, pause and seek to frame **59**. Select **Commuter**. He has lifted the cup by its handle with his right hand.
2. In **Interactions**, set **With** to **Caller** and **Interaction** to **Pass Coffee cup**. Click **Apply interaction**. This replaces the scheduled shelf release on frame **68**.
3. Review frames **59–71**. Both hands meet at the handle on frame **64**. On frame **66**, the Caller takes the cup in his left hand. The commuter lets go and the Caller draws the cup closer. The angle stays locked throughout.
4. Click a segment on the **Coffee cup** timeline row to inspect its owner and grip. **Undo** restores the two arms and the shelf release together. Use **Save new copy** to keep this version.

For a ready-made example, open **Project → Project library → Sequence**. Choose **Cup handover** under **Scene to add**, click **Add scene**, then **Edit scene**. Press **Play** to watch just that scene. **Add scene** appends the example to the current film. Select it and click **Remove scene** when you want to restore your previous scene order.

**Try a greeting.** Open **Play bus-stop demo** again and pause on frame **84**. Choose **Commuter** and **Caller**, then **Handshake** or **High-five** and click **Apply interaction**. Use **Undo** to try the other greeting from the same frame.

Choose an interval with both arms free of conflicting actions. If the hands cannot meet, move the actors closer together. A pass appears when the selected actor is holding a prop. It keeps the prop’s grip, scale and starting angle and creates a new attachment key for the recipient.

## Smart camera and character spacing

Open **Framing → Camera & layers → Camera framing**. The two shot tools work from the beginning of the current shot up to the next cut. If there are no cuts they use the whole scene.

- **Smart frame** fits the visible cast, including hair, hands, shoes, nods and raised palms. It makes room for entrances, exits, titles and captions. During dialogue the view eases towards the speaker while keeping the listener visible. A character already outside the stage can still enter or leave normally.
- **Reframe shot** runs the same calculation again. The move is saved in the shot, so it plays the same way in the editor, exported frames and Sequence. Run it again after moving actors, changing timing or adjusting a cut. It replaces the shot’s existing pan, zoom, push and tracking settings. Your scene camera keys and other shots stay in place. You can fine-tune **Pan X**, **Pan Y** or **Zoom** afterwards. **Undo** restores the prior framing.
- **Check spacing** scans the shot for crowded heads, bodies, legs and shoes. It stops at the first problem and names the pair. Checking alone leaves their poses untouched. Select the character you want to move in **Pose & figures** before checking.
- If a safe correction is available, a button such as **Space Osaka** appears. It moves that character to a free bench place or shifts a standing actor by the same amount throughout the shot. A smart shot is reframed automatically. Use **Undo** to reverse both changes. Check again for any remaining pairs. Deliberate hand contact, held props, other seat types and full-body action clips can require manual adjustment.

**Try the bench scene.** Open **Project → Public library → Play Two Strangers, One Bench** and pause. All seven shots use the smart camera. Watch the view widen before Osaka arrives. In **Salam**, compare frames **253** and **302** as Samir and Osaka take turns. Run **Check spacing** on that shot. Then visit **New friends** and check frame **549**. Their hands meet while their bodies stay separate. To try the camera yourself, choose **Wide** at the start of a shot and then **Smart frame**. Save a copy to keep your experiment.

## Frame shots and cut between them

Open **Camera & layers → Camera framing**. The four presets below start a shot at the playhead. If a shot already starts there, the preset updates it. Use **Undo** to reverse the change.

- **Wide** shows the full stage at the cut.
- **Close-up** frames the selected actor’s face and upper body.
- **Track actor** follows the selected character as they move, keeping the view inside the set near an edge.
- **Push in** eases from the current view toward the selected actor over one second, then holds the new framing. The move shortens to fit before an existing cut. Leave at least two frames and some room to zoom in.

**Try five shots in Right on Time.** Open **Play bus-stop demo**, pause and select **Commuter** in **Pose & figures**. Choose **Track actor** on frame **1** and **Wide** on frame **19**. On frame **45**, click **Push in** to move closer as he lifts the cup. Switch to **Caller** for a **Close-up** on frame **64**. Choose **Wide** on frame **83** for the reply. Return to frame **1** and press **Play**. Click a block on the **Shots** row to revisit its first frame.


Seek to the first frame of a new shot and choose **Split shot at playhead**. Under **Camera framing**, choose **Current shot**, then adjust zoom and pan. Click a shot to jump to its start. Drag the divider between shots to retime a cut, or focus it and use the arrow keys to move one frame at a time. **Remove preceding cut** extends the previous framing through the selected shot.

For a smooth push-in, choose **Scene camera keyframe** and set different camera values at two frames. In *The Call*, the close-up starts on frame 19 and the return to wide starts on frame 69. Moving either cut keeps the prop and sound cues at their original times.

For a tracking shot, pause the bus-stop scene on frame 1 and choose **Camera & layers → Follow actor → Commuter**. The current composition becomes the reference. The camera moves with the actor’s hips across that shot, including movement from an action. **Pan X**, **Pan Y** and **Zoom** still adjust the composition. To stop tracking at a cut, split the shot there and set **Follow actor** to **Off** in the new shot.

## Export a storyboard

Open **Play phone pickup** and pause. Under **Export**, choose **Export storyboard PNG** to download the wide, close-up and return-to-wide shots in timeline order. Each panel shows the shot’s inclusive frame range, the still’s frame number and its timecode (hours:minutes:seconds:frames). Frame 1 starts at timecode 00:00:00:00.

The editor uses the middle frame of each shot by default. For a specific pose, seek to it and choose **Use playhead as shot still**, then export again. That choice is saved with the project. If you move a cut past the chosen frame, the panel uses the new midpoint. For scenes with more than 12 shots, choose a **Storyboard page** and export each page individually.

## Keep several projects in the browser

1. Open **Play phone pickup** and pause. In **Project → Project library**, enter **Phone pickup v1** under **Copy name**, then click **Save new copy**. Leaving the name blank uses the scene’s name.
2. Open **Play bus-stop demo** and save it as **Bus stop v1**. Choose **Phone pickup v1** under **Saved copies**, then **Open copy**. Its actors, shots, media, and rehearsal mark return together.
3. After editing, click **Update copy** to keep those changes in the open library copy. For a separate version, enter a new name and choose **Save new copy**. A duplicate name is rejected.
4. Select a name under **Saved copies** to see its thumbnail, duration and local save time. **Save new copy** and **Update copy** capture the current playhead frame, so pause on a pose you recognize. To add a thumbnail to an older copy, open it and choose **Update copy**.
5. To rename a saved version, select it, enter a **New copy name**, and choose **Rename copy**. You can do this while editing another scene. The scene title and save time stay the same.
6. Automatic drafts and **Save (browser)** use separate storage. A named copy changes only when you update it. Copies stay in this browser; use **Download project** for a backup or to move a scene to another device.

## Start a new animation from a scene template

Open **Project → Project library → Scene templates**. Choose **Bus stop** under **Template** and click **New from template**. The new scene opens paused on frame **1** with the commuter, street, bus-stop sign, shelf and coffee cup. The camera holds the original wide view. The road stays clear until you add your own action.

**Try a different story.** In **Props**, set the cup’s **Stage X** to **365** and click **Set attachment key**. In **Pose & figures**, select **Commuter**, click **Walk to**, then click the pavement just left of the shelf. Use **Save new copy** to keep your animation. Starting from **Bus stop** again restores the original layout.

**Make a template with your own framing.**

1. Open **Play bus-stop demo** and pause. To keep the original animation, save a named copy before starting a new scene.
2. On frame **25**, choose **Split shot at playhead**. In **Camera & layers**, edit **Current shot** and set **Zoom** to **1.25×** and **Pan X** to **−10**.
3. Under **Scene templates**, enter **Route 18 studio** in **Template name** and choose **Save as template**. You can save at any frame. The template uses the cast’s opening poses and visibility, plus the first placement of each prop. The cup starts on the shelf even if you save during the lift.
4. Select **Route 18 studio** and choose **New from template**. Step from frame **24** to **25** to see the saved cut. The new project keeps the stage size, frame rate, background, imported artwork, prop grips, camera keyframes and shots. **Follow actor** tracks the new performance.

You can now create fresh movement, hand attachments, dialogue, titles and sound. Custom templates live in this browser. **Remove template** removes the selected custom setup after confirmation. Existing projects keep their own copies of the scene.

## Join scenes into a film

Open **Project → Project library → Sequence**. The starter order is **The Call** followed by **Right on Time**. Choose **Play sequence** to prepare the film and open its player. Use the player controls to pause or scrub. The caller’s last wide shot dissolves into the bus-stop opening title from **7.5 to 8.5 seconds**. The film ends at **16 seconds**. **Close** returns to your editing frame.

To use your own work, choose **Save new copy** in Project library. Under **Sequence**, pick that copy in **Scene to add** and click **Add scene**. Click a thumbnail in **Scene order** to select it. Each row shows the scene’s start time and duration. For example, **0:08 · 8 s** means the scene starts eight seconds into the film and runs for eight seconds. With four or more scenes, use the list above the thumbnails to jump to a scene. **Remove scene** affects only the sequence. The browser remembers the order, including an empty list. Each added copy keeps the version you picked. To include later edits, update the library copy and add it again.

**Try reordering.** Drag the **Right on Time** thumbnail above **The Call** and release when the line appears at the top. On a touchscreen, drag the dotted grip or the picture. Press **Escape** during a drag to cancel. Drag it back below **The Call** to restore the original dissolve. You can also select a scene and use **↑** (Move up) or **↓** (Move down).

**Choose a transition.** The **Transition in** menu between two thumbnails controls how the lower scene begins. Choose **Dissolve** to blend the two pictures, **Fade through black** to darken the first shot to black and bring up the second, or **Cut** for an instant switch. Click **Play sequence** and scrub around **8 seconds**. At that point a dissolve shows both scenes equally and a fade shows black.

The transition lasts one second, centred on the join. It shortens automatically for scenes under one second. Sound cues and total film length stay on their original timeline. New scenes start with **Cut**. Each transition moves with its scene and takes effect when that scene has a predecessor.

**Share the film.** Choose **Sequence → Share film** to preview the assembled MP4. Choose **Save MP4** to keep a copy or **Share via device** to send it to an app. The file is `stickman-sequence.mp4`. **Export video** also supports WebM.

To check the example, open **The Call** followed by **Right on Time** and export it. Play the 16-second film and listen for the phone ring. Look for the blended picture at **8 seconds**. Both lines of dialogue play near the end.

The first scene sets the film’s dimensions. Other aspect ratios fit inside that frame with black bars. Scenes keep their own frame rates, cuts, titles, captions, dialogue, music and effects. The sequence edit and preview are separate from the open scene.

**Save and reopen an editable film.** Choose **Save film** to write one `stickman-film.json` file containing every scene in order, its transition, poses and timing, and its embedded images and recordings. In a fresh browser, open **Project → Project library → Sequence → Open film → Choose film file…** and select it. Opening a film replaces the current sequence. Save the current film first if you want both versions.

To change the cup lift, select **Right on Time** under **Scene order** and choose **Edit scene**. Pause on frame **59**, when the cup is raised, and drag the commuter’s right hand. The example’s **Lock prop angle** key on frame **51** keeps the cup level as you edit the lift. Step through the neighbouring frames to shape the lift and hold. **Update scene** stores the edit in that sequence entry. **Play sequence**, **Save film**, and **Export video** also include current edits to the scene you opened from Sequence. The cup lift is around **12.83 seconds** into the film. The transition stays centred at **8 seconds**.

### Watch and edit Under Pressure

1. Open **Project → Project library → Sequence**. If you want to keep your current sequence, choose **Save film** first. Opening another film replaces the current sequence.
2. Choose **Open film → Under Pressure · 60 s**. You’ll see six scenes totalling **60 s**. Choose **Play sequence** and let the editor prepare the film. The phone ring, footsteps, passing bus and two recorded lines have sound. The rest of the conversation uses speech bubbles.
3. Choose **Close** to return to the editor. Select **The one that got away** in **Scene order**, then **Edit scene**. At frame **45** the cup changes hands. Step through the transfer with **Prev** and **Next**. The handle stays in the caller’s left hand as the bus passes.
4. In the same scene, select **Caller** and open **Animation → Face**. **Surprised** is selected at frame **55** and **Sad** at frame **86**. Change either preset to try a different reaction. In the last scene, **Under pressure**, the commuter laughs and both characters finish with a smile.
5. Choose **Update scene** after editing. **Save film** keeps the editable version. **Export video** renders all six scenes together. Opening **Under Pressure · 60 s** again gives you a fresh copy of the original.

| Start | Scene | What to look for |
| --- | --- | --- |
| 0:00 | The appointment | Phone pickup at the park bench |
| 0:08 | The rehearsal | A dissolve to the bus stop and a push toward the candidate |
| 0:18 | A spare coffee | A stranger arrives with a cup |
| 0:28 | The one that got away | The handoff, passing bus and two spoken lines |
| 0:38 | Finch & Co. | Alternating close-ups |
| 0:50 | Under pressure | The final question and a nervous toast |

**Use the example without a file.** Anyone with this version of the animator can choose **Open film → Use example: The Call → Right on Time**. This opens a working copy with the dissolve and higher cup lift. You can return to the built-in version through the same menu after making your own edits. To give someone your edited version, share the file produced by **Save film**.

## Smooth playback and 30 fps video

Open **Export → Motion**. This choice is saved with the scene and carried into Sequence. Keep the **FPS** field in the top bar at its current value when you want the story to run for the same length. Changing that field changes the speed of the timeline. A new timeline can use up to 30 fps.

- **Timeline FPS** plays the authored poses at their original rate. Earlier projects open this way.
- **Smooth 24 fps** or **Smooth 30 fps** samples the motion at the chosen rate. The editor calculates intermediate body poses, facial expressions, camera movement and hand positions. It keeps the previous view until the cut. A still pose stays still. The editing timeline and paused frame numbers remain unchanged.
- **Export MP4**, **Export WebM**, **Export range WebM** and **Export frames + audio** use the selected rate. **Export PNG frame**, **Export PNG sequence** and **Export GIF** use the editable timeline frames. In Sequence, each scene uses its own motion setting.

**Try it on Two Strangers, One Bench**

1. Save a copy of your current work. Choose **Project → Public library → Play Two Strangers, One Bench**. Pause and open **Export**. Keep **FPS** at **24**.
2. Compare **Timeline FPS** and **Smooth 30 fps** with **Play**. Watch Osaka enter, Samir raise his palm, and both characters shake hands. Try **Smooth 24 fps** on a lower-rate project such as **Play phone pickup** to see new poses between the 12 fps frames.
3. With the bench scene open, choose **Full HD · 1080p** under **Video size**, choose **Smooth 30 fps** and click **Export MP4**. The portrait video should last 28 seconds and contain 840 frames at 1080 × 1920. Check the cut at 10 seconds, listen for Samir’s “Assalamu Alaikum” and Osaka’s “Wa Alaikum Salam”, then watch the right-handed handshake near 23 seconds.
4. When the browser supports frame-by-frame encoding, the export message shows the output rate. If it says **real-time recording**, playback performance can affect the frame count. For precisely numbered images, choose **Export frames + audio**.

Illustrated characters now have softer ground shadows, separate contact shadows under the shoes and a gentle light gradient on their shirts. The shadows lighten as the foot lifts.

## Save, reopen and export

Choose **Export → Video size**. **Full HD · 1080p** is the default. **HD · 720p** reduces the pixels encoded per frame and is useful on phones or when the browser runs short of memory. This setting applies to scene and range videos, **Save video**, **Share video**, Sequence movies and **Export frames + audio** for the current editor session. Individual PNGs use the full stage dimensions.

| Stage | Full HD · 1080p | HD · 720p |
| --- | --- | --- |
| 9:16 Shorts | 1080 × 1920 | 720 × 1280 |
| 16:9 | 1920 × 1080 | 1280 × 720 |
| 1:1 | 1080 × 1080 | 720 × 720 |

For a phone-sized example, choose **9:16 Shorts**, **HD · 720p** and **Share video**. Review the 720 × 1280 preview, then choose **Save MP4** or **Close**. Keep the tab visible during export. The editor can retry a video encoder failure with real-time recording when supported. Use **Cancel export** in the progress bar to stop a scene, range or ZIP export and return to editing.

### Phase 8.7 — Custom export

Open **Advanced → Export → More export options → Custom export** or search for **Custom export** in **Find tools**. These settings affect this export only. The project stage, timeline fps, rehearsal range, playhead and undo history stay unchanged.

1. Choose **Format**. **PNG still** starts at the playhead. Drag **Source frame** to pick another frame. **PNG sequence (ZIP)**, **WebM** and **MP4** start with the marked rehearsal range, or the whole scene if there is no range.
2. Choose **Canvas**. **Match stage** uses the current **Video size**. Try **Shorts / Reels · 9:16** (1080 × 1920), **Portrait feed · 4:5** (1080 × 1350), **Square · 1:1** (1080 × 1080) or **Widescreen · 16:9** (1920 × 1080). Enter your own **Width** and **Height** from 16 to 4096 pixels each. Video requires even dimensions.
3. Under **Framing**, **Fit entire stage** centres the complete image with padding in the scene colour. **Fill and crop** centres the image and cuts off excess edges. Neither stretches the actors. Scrub **Source frame** to check faces, props and captions at different points.
4. For PNGs, enable **Transparent background** to remove the backdrop, background decorations, overall lighting tint and padding. The checkerboard shows clear areas. Visible figures, props, foreground objects, rain and captions remain. Vehicle cutaways have a built-in backdrop, so choose a range without them. **WebM** and **MP4** are opaque.
5. For a sequence or video, enter the inclusive **First frame** and **Last frame**. **Full scene** and **Use rehearsal range** reset these fields. Choose **Output fps** from 1 to 60. The renderer samples motion at that rate while retaining scene timing. The summary shows the output frame count and duration. A partial final interval rounds up to one PNG. The WAV ends at the exact source duration.
6. Choose **Export file** to save directly. Use **Cancel export** to stop rendering. Video encoding depends on browser support. Real-time fallback may drop frames on slower machines. Use a PNG sequence when every output frame matters.

For example, at 12 timeline fps, choose **PNG sequence (ZIP)**, frames **7** through **12**, and **Output fps** **24**. Enable **Transparent background** and **Include WAV**. The ZIP contains 12 PNGs in the `frames` folder plus a half-second stereo `mix.wav` starting at the beginning of frame 7. Turn off **Include WAV** for images only. The original **Export PNG sequence** button still downloads individual frames.

### Other export and save options

For a long PNG sequence, open **Advanced → Export → More export options**. If available, check **Write ZIP directly to disk** before choosing **Export frames + audio** or using **Custom export → PNG sequence (ZIP)**. Select a destination when prompted. The editor writes each PNG as it finishes and mixes the optional WAV at the end. The regular ZIP download keeps the frames in browser storage until the archive is complete.

- **Save (browser)** writes the current project to this browser's save slot. Choose **Load saved** for that manual save. Find automatic drafts under **Project gallery → Recovery**.
- **Download project** creates a portable JSON file containing the animation, shots, prop images, captions, actions, voice, music and imported effects. **Open project** restores it. If an embedded recording or image cannot be read, your current scene stays open at the same frame. Check the status message, then choose another copy. Use downloaded files to keep multiple projects or versions.
- **Export WebM** saves the full scene with its audio mix. In Edge with the supported video and audio encoders, the editor writes each scene frame with its timestamp and stores the movie duration. You can scrub directly to a cut or gesture in the downloaded movie. Browsers using the live-recording fallback need the tab visible until recording finishes. **Export range WebM** saves only the marked rehearsal interval.
- Choose **Export GIF** for a silent loop, **Export PNG frame** for a still, or **Export PNG sequence** for individual frames.
- **Export frames + audio** packages the full scene in one ZIP. Extract it, import the numbered PNGs in the `frames` folder as an image sequence at the frame rate in the ZIP filename, and place `mix.wav` at time zero. The 48 kHz stereo WAV contains the same voice, dialogue, music and effects mix as the preview. In *The Call* at 12 fps, the ring ends as the phone attaches on frame 25, exactly two seconds in.
- **Export MP4** appears when the browser reports a supported MP4 recording format. The editor uses timestamped H.264 frames where supported, with AAC for scenes that have sound. Keep the tab visible if the browser falls back to real-time recording.

### Save or share a video

Choose **Share video** beside the stage or in **Find tools** to prepare the current scene as an MP4 with sound. For a sequence, choose **Sequence → Share film**. For a video already on your device, choose **Find tools → Open finished MP4 → Choose MP4**.

Play the preview and edit **Post caption**. Three actions appear below it.

- **Save MP4** downloads the previewed video.
- **Share via device** opens the device’s share menu with the MP4. Choose an app and review the video there. Cancel to return to the preview with your caption intact. If your browser cannot share video files, use **Save MP4**.
- **Copy caption** copies your edited text and any link you kept. Paste it in the receiving app if it takes only the video.

To try the knock-knock clip, open *Knock Knock - Mina and Jules.mp4* and play it with sound. Enter “Knock, knock. What joke should Mina tell Jules next?” followed by a blank line and the live animator link. Choose **Copy caption**, then **Share via device** or **Save MP4**.

On Android, open the [live animator](https://msherazabc-bot.github.io/stickman-animator/) in your browser. If the clip is in Downloads, select it with **Find tools → Open finished MP4 → Choose MP4**. Tap **Share via device**, choose a messaging app, and check the attached video in the draft. You can back out of the draft without sending it.

For a quick download, **Save video** beside the stage saves the current animation as MP4 where supported and WebM otherwise. **Save (browser)** in Project keeps an editable copy.

### Check site usage

To check activity on the public site, choose **Usage** in the editor footer and **Refresh totals**. The dashboard counts live editor opens (including reloads), completed scene or sequence video exports (MP4 and WebM), and successful **Share via device** handoffs. Reading the dashboard, saving another copy of an existing MP4, and cancelling the share sheet add no events. The public counters are approximate lifetime totals. They use no visitor identifier and include release checks. [Usage dashboard](https://msherazabc-bot.github.io/stickman-animator/usage.html)

## Check editing performance

Run `python tests/benchmark.py --check-storytelling` to check speaker placement, title and phrase edits, background blur, Sequence and saved projects.

Run `python -B tests/clean-package.py` from the project folder on Windows with Edge, Python 3 and Node.js 22 installed. It serves a temporary copy of the release files at the GitHub Pages path. Fresh browser profiles test First Lesson, an English voice download, English dictation with a recorded microphone input, browser save, opening a downloaded project and decoding its MP4. Mobile touch checks cover the gallery and Find tools at 320 and 390 CSS pixels. The first voice download needs internet access.

Run `python tests/benchmark.py --check-release` on Windows for the welcome tutorial, saved copies, video export and voice recording with a simulated microphone. Append `--chrome` or `--firefox` to select an installed browser. Edge is the default. Before publishing, verify real microphone permission, playback and downloaded video on target devices, including Safari on Apple hardware. Confirm the licence link and all local scripts, screenshots and examples are included in the release.

Run `python tests/benchmark.py --check-workspace` for mode switching, gallery previews, reload, draft rotation and storage failure. Use `--check-layout` to check both modes at six viewport sizes.

Run `python tests/benchmark.py --check-interview` to check the Comic controls, paired reactions, the six dialogue clips and the quiet pause, audio levels, notebook contact, shoe clearance, saved characters, earlier faces and Sequence loading.

Run `python -B tests/benchmark.py --check-text-motion` to verify command timing, preview, multiple actors, destinations, custom actions, conflicts, undo, reopening and Sequence rendering.

Run `python -B tests/benchmark.py --check-capture` to check locks, limits, low-confidence landmarks and blank-video handling. Add `--pose-photo "path/to/full-body.jpg"` to encode a moving test clip from a clear full-body photo and exercise local MediaPipe detection, preview, apply, undo, redo and reopening.

Run `python -B tests/benchmark.py --check-auto-keys` to check the wave walkthrough, preview comparison, contact accuracy, editing, undo, redo, reopening and Sequence output.

Run `python tests/benchmark.py --check-smooth` to verify 24 and 30 fps sampling, contact accuracy, clip duration, cuts, Sequence rendering, hand attachments and reopening the scene.

Run `python tests/benchmark.py --check-smart-camera` to verify shot framing, speaker changes, bench spacing, protected gestures, reopening and Sequence output.

Run `python tests/benchmark.py --check-acting` to check face switching, reaction timing, wave clearance and reopening the performance.

Run `python tests/benchmark.py --check-bench` to verify the example, seated spacing, planted feet, right-hand contact, voiced greetings, drawing styles, project reopening and bench occupancy in a fresh Edge profile.

On Windows with Microsoft Edge and Python 3.10 or later, run `python tests/benchmark.py` from the project folder. It opens a temporary browser profile and plays a 60-second bus-stop scene with two actors and a baked voice track at 12 fps. It reports how many of the 720 frames the editor rendered, how long scrub inputs and joint movements took, and how many thumbnails were repainted. The median is the middle timing. The 95th percentile shows how long the slower inputs took.

Run `python -B tests/benchmark.py --check-laughs` to check both recording previews, placement, volume, reopening and export mixing.

Run `python -B tests/benchmark.py --check-idea` to draft Mina and Jules’s missed-bus scene, edit the reply before preview and transcribe a spoken sentence through the bundled English recognizer using a simulated microphone.

Run `python -B tests/benchmark.py --check-languages` for Urdu, Hindi, Japanese, Mandarin, Arabic and English voices, language detection, native-script subtitles and audio after reopening.

Run `python -B tests/benchmark.py --check-speech` to check preview, voice preferences, generated dialogue, lip-sync, reopening and the audio mix.

Run `python -B tests/benchmark.py --check-audio-studio` to exercise local speech, phoneme timing, waveform edits, sound presets, film preparation and music ducking.

Run `python -B tests/benchmark.py --check-wardrobe` to check all six long outfits, the headscarves, the coffee scene and Cast reuse. Run `python -B tests/benchmark.py --check-costumes` for the outfit gallery, custom PNG and WebP imports, fit, Cast reuse, project and film reopening, and decoded WebM frames.

Run `python -B tests/benchmark.py --check-faces` for all eight expressions, blending, retiming, automatic eye motion, speech corrections and project reopening.

Run `python -B tests/benchmark.py --check-layout` for the editor layout at six screen widths, frame navigation and export dimensions.

Run `python tests/benchmark.py --check-cache` to compare the visible thumbnails pixel for pixel with freshly rendered frames after edits, page changes and project switches.

Run `python tests/benchmark.py --check-workflows` to replay the **Yep.** correction and **Caller hello** walkthroughs, including trimming the line and reopening the destination project. It also checks that failed imports preserve the current frame and undo history.

Run `python -B tests/benchmark.py --check-cameras` to try the four camera presets, split a moving shot, reopen the scene and compare the Sequence and WebM pictures with the editor.

Run `python -B tests/clean-package.py mobile` for touch controls, panning, posing, save and reopen, and the share preview at 390 and 320 CSS pixels. Run `python -B tests/benchmark.py --check-hd` to decode HD exports, check audio, simulate an encoder failure and verify ZIP streaming and cancellation.

Run `python tests/benchmark.py --check-stage` for stage magnification, title placement, camera follow, scene-frame pasting, the packaged frame and audio checks, and MP4 playback when supported.

Run `python -B tests/benchmark.py --check-interactions` to check the handoff, both greetings, saved copy, Sequence example and decoded WebM.

Run `python -B tests/benchmark.py --check-pickup` to start from **Bus stop**, generate the pickup, exercise all four range edits, reopen the slower lift and check the exported WebM.

Run `python tests/benchmark.py --check-grip` to test **Walk to**, undo, foot contact and the commuter’s grip, reopen the scene, and check the pickup, lift and release in the exported WebM.

Run `python -B tests/benchmark.py --check-templates` to save the bus-stop setup, reopen it after a reload, check the camera and cup, and animate an independent copy.

Run `python -B tests/benchmark.py --check-story` to open **Under Pressure · 60 s**, check the handoff, save and reopen the editable scenes, play the full minute and verify the exported WebM picture and sound. Use `--story-stills` instead for a quick timing and framing check, or `--story-mp4` to check the MP4 recording in a supported browser.

Run `python tests/benchmark.py --check-sequence` to check the thumbnails, drag and keyboard cancellation, saved order, preview, 16-second WebM and, where supported, MP4. The test checks the dissolve in preview and export, the soundtrack, and the black midpoint of a fade.

Run `python -B tests/film-roundtrip.py` to save a film in one Edge profile, open it in a second fresh profile, edit the cup lift and check the downloaded movie on both sides of the cut.

Run `python tests/benchmark.py --check-export` for the end-to-end review. It drags the phone on the bench, checks the pickup on frame 25, reopens both edited projects in a temporary browser profile, and plays the exported WebM. The check compares the decoded picture at both cuts and during the wave, and compares the ring and bench tap with the preview mix.

Run `python tests/benchmark.py --check-timing` to check pose timing, easing, undo and reopening. Run `python tests/benchmark.py --check-actions` for repeating, mirroring and applying gestures to one arm.

Run `python tests/benchmark.py --check-playback` to check the keyboard walkthrough, shortcut help, timing with repeatable short and long delays, along with pause, resume, looping and waveform alignment. The full benchmark also reports the frame numbers skipped and the gaps between browser animation callbacks.

In two consecutive headless Edge runs with GPU acceleration disabled, the updated preview rendered 715 and 719 of 720 frames in 60.05 seconds each. The longest gaps between browser callbacks were 289 ms and 188 ms. Median scrub time was 6.5–6.6 ms and median joint-move time was 0.7 ms. Across 384 scrub inputs, the editor painted 104 thumbnails. Before thumbnail caching, the same test recorded a 20.4 ms median scrub, a 5.7 ms median joint movement and 3,072 thumbnail paints.

In a third run, the browser went as long as 474 ms between callbacks. The editor rendered 706 frames in 60.06 seconds. Jumping straight to elapsed time on those same callbacks would have selected an estimated 701 distinct frames. The benchmark counts frames drawn by the editor. A physical display can present fewer frames.
