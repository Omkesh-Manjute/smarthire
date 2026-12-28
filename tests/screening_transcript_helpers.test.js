import assert from 'assert';
import {
  isWhisperSilenceHallucination,
  cleanWhisperSegments,
  stripCumulativeTranscriptOverlap,
  distributeTranscriptionToQuestions,
  buildEvaluationFallbackTakeaway,
  createQuestionTranscriptController
} from '../smarthire-react/src/utils/screeningTranscriptHelpers.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  ✓ [PASS] ${name}`);
}

console.log('====================================================');
console.log('RUNNING SCREENING TRANSCRIPT ISOLATION & WHISPER TESTS');
console.log('====================================================');

test('1. Filters Whisper silence-chunk hallucinations while preserving real speech', () => {
  const rawSegments = [
    { start: 0.0, end: 30.0, text: 'Thank you.', no_speech_prob: 0.0, avg_logprob: -0.23, compression_ratio: 0.58 },
    { start: 30.0, end: 60.0, text: 'Thank you.', no_speech_prob: 0.0, avg_logprob: -0.14, compression_ratio: 0.58 },
    { start: 60.0, end: 90.0, text: 'Thank you.', no_speech_prob: 0.0, avg_logprob: -0.18, compression_ratio: 0.58 },
    { start: 90.0, end: 127.6, text: 'Thank you So', no_speech_prob: 0.0, avg_logprob: -0.73, compression_ratio: 0.33 },
    { start: 127.6, end: 149.6, text: 'So, SFP plus supports 10 Gbps, QSFP plus supports 40 Gbps.', no_speech_prob: 0.0, avg_logprob: -0.26, compression_ratio: 1.61 },
    { start: 149.6, end: 167.5, text: 'For troubleshooting, I check TX and RX optical power.', no_speech_prob: 0.0, avg_logprob: -0.12, compression_ratio: 1.28 }
  ];

  assert.strictEqual(isWhisperSilenceHallucination(rawSegments[0]), true);
  assert.strictEqual(isWhisperSilenceHallucination(rawSegments[4]), false);

  const cleaned = cleanWhisperSegments(rawSegments);
  assert.strictEqual(cleaned.length, 2);
  assert.strictEqual(cleaned[0].text, 'So, SFP plus supports 10 Gbps, QSFP plus supports 40 Gbps.');
  assert.strictEqual(cleaned[1].text, 'For troubleshooting, I check TX and RX optical power.');
});

test('2. Keeps short genuine "Thank you." at end of answer', () => {
  const cleaned = cleanWhisperSegments([
    { start: 210.0, end: 212.0, text: 'Thank you.', no_speech_prob: 0.05, avg_logprob: -0.2, compression_ratio: 0.9 }
  ]);
  assert.strictEqual(cleaned.length, 1);
  assert.strictEqual(cleaned[0].text, 'Thank you.');
});

test('3. Midpoint-only distribution prevents boundary leakage across Q3/Q4/Q5', () => {
  const responses = [
    { questionId: 'q1', startTime: 0, endTime: 172, transcript: 'OLD CUMULATIVE JUNK Q1' },
    { questionId: 'q2', startTime: 172, endTime: 227, transcript: 'OLD CUMULATIVE JUNK Q1 Q2' },
    { questionId: 'q3', startTime: 227, endTime: 293, transcript: 'OLD CUMULATIVE JUNK Q1 Q2 Q3' },
    { questionId: 'q4', startTime: 293, endTime: 350, transcript: 'OLD CUMULATIVE JUNK Q1 Q2 Q3 Q4' },
    { questionId: 'q5', startTime: 350, endTime: 422, transcript: 'OLD CUMULATIVE JUNK Q1 Q2 Q3 Q4 Q5' }
  ];

  const segments = [
    { start: 0.0, end: 30.0, text: 'Thank you.', compression_ratio: 0.58 },
    { start: 127.6, end: 149.6, text: 'SFP plus supports 10 Gbps.', compression_ratio: 1.61 },
    { start: 179.6, end: 220.3, text: 'I would first verify interface MTU on both routers.', compression_ratio: 1.55 },
    { start: 236.2, end: 285.4, text: 'Take configuration backups and pre-configure new switches.', compression_ratio: 1.47 },
    // Crosses 293 boundary, midpoint = 292.4 -> belongs ONLY to Q3
    { start: 285.4, end: 299.4, text: 'Retain old switches and reconnect cables for rollback.', compression_ratio: 1.41 },
    { start: 306.0, end: 344.4, text: 'Provision an Azure ExpressRoute circuit with redundant BGP.', compression_ratio: 1.63 },
    // Crosses 350 boundary, midpoint = 359.75 -> belongs ONLY to Q5
    { start: 347.2, end: 372.3, text: 'During my TWDB project I handled network migration.', compression_ratio: 1.10 },
    { start: 372.3, end: 422.3, text: 'In post migration I validated connectivity and redundancy.', compression_ratio: 1.75 }
  ];

  const result = distributeTranscriptionToQuestions(responses, segments, '');
  assert.strictEqual(result[0].transcript, 'SFP plus supports 10 Gbps.');
  assert.strictEqual(result[0].transcriptSource, 'whisper');
  assert.strictEqual(result[1].transcript, 'I would first verify interface MTU on both routers.');
  assert.strictEqual(result[2].transcript, 'Take configuration backups and pre-configure new switches. Retain old switches and reconnect cables for rollback.');
  assert.strictEqual(result[3].transcript, 'Provision an Azure ExpressRoute circuit with redundant BGP.');
  assert.ok(!result[3].transcript.includes('rollback'), 'Q3 rollback sentence must not leak into Q4');
  assert.ok(!result[3].transcript.includes('TWDB'), 'Q5 TWDB sentence must not leak into Q4');
  assert.strictEqual(result[4].transcript, 'During my TWDB project I handled network migration. In post migration I validated connectivity and redundancy.');
});

test('4. Strips cumulative overlap from browser Web Speech API fallback (including minor STT revisions)', () => {
  const responses = [
    {
      questionId: 'q1',
      transcript: "I'm so so SFP plus supports 10 gbps USPS FP plus support 40 gbps using for 10g lanes and USB qsfp 28 supports 100 gbps using 425g lanes for troubleshooting I can check the transceiver compatibility TX and Rx Optical power"
    },
    {
      questionId: 'q2',
      transcript: "I'm so so SFP plus supports 10 gbps USPS support 40 gbps using for 10g lanes and USB qsfp 28 supports 100 gbps using 425g lanes for troubleshooting I can check the transceiver compatibility TX and Rx Optical power I would troubleshoot the I mean I would first verify the interface empty you on both routers"
    },
    {
      questionId: 'q3',
      transcript: "I'm so so SFP plus supports 10 gbps USPS support 40 gbps using for 10g lanes and USB qsfp 28 supports 100 gbps using 425g lanes for troubleshooting I can check the transceiver compatibility TX and Rx Optical power I would troubleshoot the I mean I would first verify the interface empty you on both routers I will use a show IP ospf neighbor"
    }
  ];

  const cleaned = stripCumulativeTranscriptOverlap(responses);
  assert.strictEqual(cleaned[0].transcript.startsWith("I'm so so SFP plus"), true);
  assert.strictEqual(cleaned[1].transcript, 'I would troubleshoot the I mean I would first verify the interface empty you on both routers');
  assert.strictEqual(cleaned[2].transcript, 'I will use a show IP ospf neighbor');
});

test('5. Fallback to stripped browser text when Whisper returns zero segments', () => {
  const responses = [
    { questionId: 'q1', startTime: 0, endTime: 30, transcript: 'Alpha beta gamma delta epsilon zeta eta theta iota.' },
    { questionId: 'q2', startTime: 30, endTime: 60, transcript: 'Alpha beta gamma delta epsilon zeta eta theta iota. Second answer here.' }
  ];

  const result = distributeTranscriptionToQuestions(responses, [], '');
  assert.strictEqual(result[0].transcript, 'Alpha beta gamma delta epsilon zeta eta theta iota.');
  assert.strictEqual(result[1].transcript, 'Second answer here.');
});

test('6. Evaluation fallback takeaway does not contradict low scores / Follow-up Needed', () => {
  const low = buildEvaluationFallbackTakeaway('Follow-up Needed', 57, ['Candidate needs deeper Azure ExpressRoute detail.'], 5);
  assert.ok(!low.toLowerCase().includes('satisfactorily'), 'Must not claim satisfactorily on Follow-up Needed');
  assert.ok(low.includes('Azure ExpressRoute'));

  const noSummaryLow = buildEvaluationFallbackTakeaway('Follow-up Needed', 57, [], 5);
  assert.ok(!noSummaryLow.toLowerCase().includes('satisfactorily'));

  const high = buildEvaluationFallbackTakeaway('Strong Match', 91, [], 5);
  assert.ok(high.includes('Strong Match') || high.includes('strong'));
});

test('7. Question transcript controller isolates Q1 -> Q2 -> Q3 and ignores stale events', () => {
  const ctrl = createQuestionTranscriptController();
  const q1Token = ctrl.beginQuestion();
  assert.strictEqual(ctrl.applyResult(q1Token, 'SFP plus supports 10 Gbps. ', 'optical power'), 'SFP plus supports 10 Gbps. optical power');

  // Advance to Q2
  const q2Token = ctrl.beginQuestion();
  assert.strictEqual(ctrl.getTranscript(), '');

  // Stale async event from Q1 must be ignored completely!
  const afterStale = ctrl.applyResult(q1Token, 'SFP plus late event. ', '');
  assert.strictEqual(afterStale, null);
  assert.strictEqual(ctrl.getTranscript(), '');

  // Genuine Q2 speech starts clean
  assert.strictEqual(ctrl.applyResult(q2Token, 'Verify interface MTU on both routers. ', ''), 'Verify interface MTU on both routers.');

  // Auto-restart commit within same Q2 preserves Q2 text only
  ctrl.commitCurrentRun(q2Token);
  assert.strictEqual(ctrl.applyResult(q2Token, 'Check duplicate router IDs.', ''), 'Verify interface MTU on both routers. Check duplicate router IDs.');

  // Advance to Q3 -> completely clean
  const q3Token = ctrl.beginQuestion();
  assert.strictEqual(ctrl.getTranscript(), '');
  assert.strictEqual(ctrl.applyResult(q3Token, 'Take configuration backups.', ''), 'Take configuration backups.');
});

console.log(`\nALL ${passed} TESTS PASSED!\n`);
