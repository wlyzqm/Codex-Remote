// Loaded only by browser-fixture.cjs. Run runBrowserChecks() in Chrome DevTools.
window.runBrowserChecks = async function () {
  const app = window.__crTest;
  const $ = selector => document.querySelector(selector);
  const pause = () => new Promise(resolve => setTimeout(resolve, 35));
  const check = (ok, message) => { if (!ok) throw new Error(message); };
  document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
  await app.selectThread('fixture'); await pause();
  const timeline = $('#timeline');
  const push = async () => { for (let i=0;i<6;i++) { app.handleNotification('item/agentMessage/delta', {threadId:'fixture',turnId:'turn',itemId:'message-54',delta:'\nBrowser regression '+i}); await pause(); } };
  timeline.scrollTop=timeline.scrollHeight; await push();
  check(timeline.scrollTop>0 && timeline.scrollHeight-timeline.clientHeight-timeline.scrollTop<2, 'Streaming stopped following the bottom');
  timeline.scrollTop=700; await push(); check(timeline.scrollTop===700,'Streaming lost the reading position');
  app.openProjectFiles(); await pause(); await pause();
  check($('[data-project-entry]').dataset.projectEntryType==='directory','Folder order');
  const boxes=document.querySelectorAll('[data-project-select]'); boxes[0].click();boxes[1].click();
  check(app.state.projectFileSelection.size===2,'Mixed file/folder selection');
  await app.openProjectFile('/fixture/project/long.txt');
  check($('#projectPreviewMode').value==='code','Default source mode');
  check($('#projectFileCode').parentElement.scrollWidth <= $('#projectFileCode').parentElement.clientWidth+1,'Code wrapping overflow');
  await app.openProjectFile('/fixture/project/readme.md');$('#projectPreviewMode').value='formatted';app.renderProjectPreview();
  check(!!$('#projectFileRendered h1'),'Markdown heading not rendered');
  await app.openProjectFile('/fixture/project/data.json');$('#projectPreviewMode').value='formatted';app.renderProjectPreview();
  check($('#projectFileRendered').textContent.includes('\n  "name"'),'JSON not formatted');
  $('#projectFilesDialog').close();app.openStatusDialog();$('#openCodexSettings').click();await pause();await pause();
  const input=$('#codexConfigSource'); const saved=input.value;
  input.value += '\n# browser editor check\n'; input.dispatchEvent(new Event('input'));
  check($('#codexConfigHighlight').textContent.includes('# browser editor check'),'Editor text not synchronized');
  check(!!$('#codexConfigHighlight .token-comment'),'TOML syntax highlighting');
  const styles=getComputedStyle(input), overlay=getComputedStyle($('#codexConfigHighlight'));
  check(styles.font===overlay.font&&styles.padding===overlay.padding,'Editor caret/highlight alignment');
  input.value=Array.from({length:80},(_,i)=>`key${i} = "value"`).join('\n');input.dispatchEvent(new Event('input'));
  input.scrollTop=300;input.dispatchEvent(new Event('scroll'));check($('#codexConfigHighlight').scrollTop===input.scrollTop,'Editor scroll not synchronized');
  input.value=saved;input.dispatchEvent(new Event('input'));
  $('#showCodexAuth').click();check(!$('#authEditorPanel').hidden&&$('#configEditorPanel').hidden,'Auth tab switch');
  check(!!$('#codexAuthHighlight .token-string'),'JSON highlighting');
  $('#configFileTab').click();
  const heights=[...document.querySelectorAll('#codexSettingsDialog button')].map(button=>button.getBoundingClientRect().height);
  const minimumTarget = matchMedia('(max-width: 720px), (pointer: coarse)').matches ? 44 : 40;
  check(heights.every(height=>height+0.5>=minimumTarget),'Settings button below minimum height');
  check(document.documentElement.scrollWidth<=innerWidth,'Page horizontal overflow');
  $('#codexSettingsDialog').close();await pause();
  check(!input.value&&!$('#codexAuthSource').value,'Credentials retained after close');
  return {viewport:[innerWidth,innerHeight],streaming:'bottom and reading position preserved',files:'sorted, mixed selection, wrap, Markdown, JSON',editor:'TOML/JSON highlighting, tab, scroll, caret alignment, credential cleanup',buttons:`at least ${minimumTarget}px`,overflow:0};
};


// Open the fixture without a thread hash in a viewport no wider than 720px.
window.runMobileHistoryChecks = async function () {
  const app = window.__crTest;
  const $ = selector => document.querySelector(selector);
  const check = (ok, message) => { if (!ok) throw new Error(message); };
  const wait = async predicate => {
    for (let i = 0; i < 120; i++) {
      if (predicate()) return;
      await new Promise(resolve => setTimeout(resolve, 20));
    }
    throw new Error('Timed out waiting for mobile route');
  };
  const list = $('#threadList');
  const detailVisible = () => $('#appView').classList.contains('mobile-detail');
  const linked = id => () => detailVisible() && location.hash === `#thread=${id}`;
  check(matchMedia('(max-width: 720px)').matches && !location.hash, 'Start at the narrow thread list');
  await wait(() => $('[data-thread-id="fixture-7"]'));
  const card = $('[data-thread-id="fixture-7"]');
  card.scrollIntoView({block:'center'});
  const scroll = list.scrollTop;
  const count = list.querySelectorAll('[data-thread-id]').length;
  check(scroll > 0, 'Scroll fixture failed');
  card.click();
  await wait(linked('fixture-7'));
  const image = new Image(); image.src = '/icon.png';
  app.openImageViewer(image);
  check($('#imageViewerDialog').open, 'Image viewer did not open');
  history.back();
  await wait(() => !$('#imageViewerDialog').open);
  check(linked('fixture-7')(), 'Back from image left the thread');
  history.back();
  await wait(() => !detailVisible() && !location.hash && list.scrollTop === scroll);
  check($('#projectSelect').value === '' && list.querySelectorAll('[data-thread-id]').length === count, 'Back changed the list filter');
  history.forward();
  await wait(linked('fixture-7'));
  app.state.subagents.set('fixture-child', {id:'fixture-child',parentId:'fixture-7'});
  await app.navigateToAgentThread('fixture-child');
  await wait(linked('fixture-child'));
  history.back();
  await wait(() => !detailVisible() && !location.hash && list.scrollTop === scroll);
  history.forward();
  await wait(linked('fixture-child'));
  check(app.state.agentRootId === 'fixture-7', 'Forward lost the parent agent');
  $('#mobileBackButton').click();
  await wait(linked('fixture-7'));
  $('#mobileBackButton').click();
  await wait(() => !detailVisible() && !location.hash && list.scrollTop === scroll);
  return {back:'list, same scroll and filter',forward:'thread and subagent',image:'first Back closes only preview',inAppBack:'parent then list'};
};


// Narrow viewport: direct actions, compositor keyboard fallback and real DOM diff rendering.
window.runMobileWorkbenchChecks = async function () {
  const $ = selector => document.querySelector(selector);
  const app = window.__crTest;
  const check = (value, message) => { if (!value) throw new Error(message); };
  const wait = () => new Promise(resolve => setTimeout(resolve, 60));
  await app.selectThread('fixture'); await wait();
  check(getComputedStyle($('.title-status-line')).display !== 'none' && $('#threadStatusLabel').textContent === '工作中', 'Mobile state is invisible');
  check(!$('#mobileStopButton').hidden && $('#mobileStopButton').getBoundingClientRect().width >= 44, 'Active Stop is not directly tappable');
  check($('#sendLabel').textContent === '引导当前轮次', 'Steering is ambiguous');
  check($('#composerAttachButton').tagName === 'BUTTON', 'Attachment trigger is not keyboard accessible');
  app.state.pendingRequests.set('fixture-approval', {key:'fixture-approval'});
  app.renderRequestCount();
  check(!$('#mobileRequestsButton').hidden && $('#mobileRequestsButton').getAttribute('aria-label').includes('1'), 'Pending request not visible');
  app.state.pendingRequests.delete('fixture-approval');
  app.renderRequestCount();
  check($('#mobileRequestsButton').hidden, 'Empty approval shortcut still visible');

  const full = window.visualViewport.height;
  const shortened = Math.max(170, Math.floor(full - 140));
  const composer = $('#composerInput');
  composer.focus();
  Object.defineProperty(visualViewport, 'height', {configurable:true, value:shortened});
  try {
    visualViewport.dispatchEvent(new Event('resize')); await wait();
    check($('#sendButton').getBoundingClientRect().bottom <= shortened, 'Keyboard-size viewport hides Send');
    check($('#timeline').clientHeight > 38, 'Keyboard-size viewport collapses the transcript');
  } finally {
    delete visualViewport.height;
    composer.blur(); visualViewport.dispatchEvent(new Event('resize')); await wait();
  }
  check(!document.documentElement.style.getPropertyValue('--composer-viewport-height'), 'Keyboard fallback did not clear');
  check(!performance.getEntriesByType('resource').some(entry => entry.name.includes('HarmonyOS_Sans_SC.ttf')), 'Default workbench fetched the 20 MiB font');

  const file = 'send/components/thread-toolbar.js';
  const diff = `diff --git a/${file} b/${file}\n--- a/${file}\n+++ b/${file}\n@@ -1 +1 @@\n-old\n+${'new-line-'.repeat(50)}`;
  app.handleNotification('turn/diff/updated', { threadId:'fixture',turnId:'turn',diff }); await wait();
  const fileDetails = $('#timeline .review-diff-file');
  check(fileDetails && !fileDetails.open, 'Per-file diff is not initially collapsed');
  fileDetails.closest('details.execution-item').open = true;
  fileDetails.querySelector('summary').click(); await wait();
  const code = fileDetails.querySelector('.review-diff-lines');
  check(fileDetails.open && code.scrollWidth <= code.clientWidth + 1, 'Long diff line does not wrap');
  app.renderTimeline(); await wait();
  check($('#timeline .review-diff-file').open, 'Live refresh closed the reviewed file');
  return {viewport:[innerWidth,innerHeight],controls:'status, pending, stop and steer',keyboard:'send stays visible',font:'no download',diff:'fold and wrap retained'};
};


// Run on the fixture with #thread=fixture-long and the modern history API enabled.
window.runPagedHistoryChecks = async function () {
  const app = window.__crTest;
  const $ = selector => document.querySelector(selector);
  const turnIds = () => app.state.selectedThread.turns.map(turn => turn.id);
  const wait = async predicate => {
    for (let i = 0; i < 100; i++) {
      if (predicate()) return;
      await new Promise(resolve => setTimeout(resolve, 25));
    }
    throw new Error("Timed out waiting for history page");
  };
  const check = (value,message) => { if (!value) throw new Error(message); };
  await wait(() => app.state.timelineHistory?.threadId === "fixture-long");
  check(turnIds().join(",") === "long-16,long-17,long-18,long-19,long-20,long-21", "Initial page is not the latest six turns");
  let oldHead = $('[data-turn-id="long-16"]').getBoundingClientRect().top;
  // A synthetic click isolates scroll anchoring from the test runner's
  // automatic scroll-to-click behavior.
  $("#timeline").scrollTop = 0;
  oldHead = $('[data-turn-id="long-16"]').getBoundingClientRect().top;
  $('[data-load-older="remote"]').click();
  await wait(() => turnIds().length === 12 && !app.state.timelineHistoryBusy);
  check(turnIds()[0] === "long-10", "Older page is not chronological");
  check(Math.abs($('[data-turn-id="long-16"]').getBoundingClientRect().top - oldHead) < 4, "Loading moved the reading position");
  await app.refreshSelectedThread(true);
  check(turnIds().length === 12 && turnIds()[0] === "long-10", "Refreshing discarded loaded history");
  for (const expected of [18,22]) {
    $('[data-load-older="remote"]').click(); await wait(() => turnIds().length === expected && !app.state.timelineHistoryBusy);
  }
  check(!app.state.timelineHistory.nextCursor && !$('[data-load-older]'), "End of history did not terminate the cursor");
  check(new Set(turnIds()).size === 22, "Duplicate history");
  return {firstPage:6,total:22,oldest:turnIds()[0],readingPosition:"preserved",liveRefresh:"kept older pages"};
};


// Exercises shared floating surfaces against the browser fixture (no requests are approved).
window.runOverlayChecks = async function () {
  const $ = selector => document.querySelector(selector);
  const check = (ok, message) => { if (!ok) throw new Error(message); };
  const wait = async predicate => {
    for (let i = 0; i < 160; i++) {
      if (predicate()) return;
      await new Promise(resolve => setTimeout(resolve, 20));
    }
    throw new Error('Timed out waiting for overlay');
  };
  const touch = matchMedia('(max-width: 720px), (pointer: coarse)').matches;
  const target = touch ? 44 : 40;
  const dimensions = selector => $(selector).getBoundingClientRect();
  const close = selector => $(selector + ' [data-close-dialog]').click();
  const contained = selector => {
    const box = dimensions(selector);
    check(box.top >= -1 && box.bottom <= innerHeight + 1 && box.left >= -1 && box.right <= innerWidth + 1, 'Overlay outside viewport: ' + selector);
  };
  const named = selector => {
    const title = $(selector).getAttribute('aria-labelledby');
    check(title && document.getElementById(title).textContent.trim(), 'Unnamed dialog: ' + selector);
  };
  await wait(() => window.__crTest.state.selectedThread?.turns?.length);
  $('#threadMenuButton').click();
  check(!$('#threadMenu').hidden, 'Thread actions did not open');
  contained('#threadMenu');
  check(dimensions('[data-thread-action="results"]').height >= (touch ? 44 : 36), 'Action menu row below target');
  $('[data-thread-action="results"]').click();
  await wait(() => $('#resultsBody .result-state'));
  contained('#resultsDialog'); named('#resultsDialog');
  close('#resultsDialog');
  $('#threadMenuButton').click();
  $('[data-thread-action="review"]').click();
  const select = $('#reviewTargetType');
  contained('#reviewDialog'); named('#reviewDialog');
  check(dimensions('#reviewTargetType').height >= target && dimensions('#reviewSubmit').height >= target, 'Review control below target');
  select.value = 'commit'; select.dispatchEvent(new Event('change', {bubbles:true}));
  check(!$('#reviewTargetValueField').hidden, 'Native select cannot reveal a dependent field');
  close('#reviewDialog');
  $('#threadMenuButton').click();
  if (matchMedia('(max-width: 720px)').matches) $('[data-thread-action="requests"]').click();
  else { $('#threadMenuButton').click(); $('#requestsButton').click(); }
  await wait(() => $('#requestsDialog').open);
  contained('#requestsDialog'); named('#requestsDialog');
  check(dimensions('.request-history > summary').height >= target, 'History trigger below target');
  close('#requestsDialog');
  return {threadMenu:'contained', results:'named and scroll-contained', review:'native select and target sizes', requests:'named and scroll-contained'};
};

// Verify identity as well as pixels: restoring scroll or folds after replacing
// the old nodes is not enough to preserve text selection and keyboard focus.
window.runStreamingStabilityChecks = async function () {
  const app = window.__crTest;
  const timeline = document.querySelector('#timeline');
  const frames = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const check = (ok, message) => { if (!ok) throw new Error(message); };
  const notify = (event, data) => app.handleNotification(event, {threadId:'fixture', turnId:'turn', ...data});
  await app.selectThread('fixture');
  await frames();
  app.state.selectedThread.turns[0].items.unshift(...Array.from({length:24}, (_, i) => ({
    type:'agentMessage', id:'archive-'+i, text:'Archived message '+i,
  })));
  const path = 'fixture.txt';
  const diff = [`diff --git a/${path} b/${path}`, `--- a/${path}`, `+++ b/${path}`, '@@ -1,200 +1,200 @@',
    ...Array.from({length:200}, (_, i) => `-before ${i}\n+after ${i}`)].join('\n');
  notify('turn/diff/updated', {diff});
  await frames();
  const inner = timeline.firstElementChild;
  const previous = timeline.querySelector('[data-item-id="archive-1"]');
  const active = timeline.querySelector('[data-item-id="message-54"]');
  const file = timeline.querySelector('.review-diff-file');
  const diffLine = file.querySelector('.review-diff-line');
  const selectedText = previous.querySelector('.message-text p').firstChild;
  const selection = getSelection();
  const oldText = selectedText.textContent;
  previous.scrollIntoView({block:'center'});
  selection.setBaseAndExtent(selectedText, 0, selectedText, oldText.length);
  const readingTop = timeline.scrollTop;
  const delta = async () => {
    notify('item/agentMessage/delta', {itemId:'message-54', delta:'\nstream continuation'});
    await frames();
  };
  await delta();
  check(selection.toString() === oldText && selection.anchorNode === selectedText, 'Streaming interrupted selection in an older message');
  check(timeline.scrollTop === readingTop && previous.isConnected && timeline.firstElementChild === inner, 'Streaming replaced history or moved the reading position');
  check(!active.isConnected && timeline.querySelector('[data-item-id="message-54"]').textContent.includes('stream continuation'), 'Live item did not update');
  check(diffLine.isConnected && !file.open, 'A collapsed diff was replaced or opened');
  selection.removeAllRanges();
  const tool = file.closest('.execution-item');
  tool.open = true;
  file.open = true;
  const summary = file.querySelector('summary');
  summary.focus();
  await frames();
  const focusTop = timeline.scrollTop;
  for (let i=0; i<12; i++) await delta();
  check(document.activeElement === summary && file.open && tool.open && timeline.scrollTop === focusTop, 'Live stream lost focus, fold, or reading position');
  // Exercise the complete path used for an updated turn snapshot too.
  const snapshot = structuredClone(app.state.selectedThread.turns[0]);
  snapshot.status = 'completed';
  notify('turn/completed', {turn:snapshot});
  await frames();
  check(document.activeElement === summary && previous.isConnected && diffLine.isConnected, 'Turn completion discarded unchanged history');
  summary.blur();
  file.open = false;
  tool.open = false;
  timeline.scrollTop = timeline.scrollHeight;
  await delta();
  check(timeline.scrollHeight - timeline.clientHeight - timeline.scrollTop < 2, 'Timeline stopped following the bottom');
  notify('turn/diff/updated', {diff:diff.replace('after 0', 'changed patch body')});
  await frames();
  check(timeline.querySelector('.review-diff-lines').textContent.includes('changed patch body'), 'Diff update stayed cached');
  await app.selectThread('fixture-long');
  await frames();
  check(!previous.isConnected && !timeline.textContent.includes('stream continuation'), 'Switched thread kept a timeline node from a different thread');
  return {viewport:[innerWidth,innerHeight], selection:'preserved', keyboard:'focus and fold preserved', bottom:'follows', snapshot:'updates only changed rows', diff:'invalidated when content changes'};
};
