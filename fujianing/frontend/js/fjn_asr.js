/**
 * 姓名：付佳宁 | 学号：24002120623 |
 * 时间：2026-11-25 | 大模型：DeepSeek-V4.1-Flash
 * 说明：语音识别页面交互，支持浏览器录音/上传音频并调用 /api/asr/recognize
 */
(function () {
  'use strict';

  // ============ DOM ============
  var fjnMicBtn = document.getElementById('fjnAsrMic');
  var fjnMicIcon = document.getElementById('fjnAsrMicIcon');
  var fjnRecordText = document.getElementById('fjnAsrRecordText');
  var fjnTimer = document.getElementById('fjnAsrTimer');
  var fjnDrop = document.getElementById('fjnAsrDrop');
  var fjnFileInput = document.getElementById('fjnAsrFile');
  var fjnBrowseBtn = document.getElementById('fjnAsrBrowse');
  var fjnDropInner = document.getElementById('fjnAsrDropInner');
  var fjnFileInfo = document.getElementById('fjnAsrFileInfo');
  var fjnFileName = document.getElementById('fjnAsrFileName');
  var fjnPlayer = document.getElementById('fjnAsrPlayer');
  var fjnRemoveBtn = document.getElementById('fjnAsrRemove');
  var fjnSubmitBtn = document.getElementById('fjnAsrSubmit');
  var fjnStatus = document.getElementById('fjnAsrStatus');
  var fjnResultEl = document.getElementById('fjnAsrResult');
  var fjnModelEl = document.getElementById('fjnAsrModel');
  var fjnMetaEl = document.getElementById('fjnAsrMeta');
  var fjnMetaInfo = document.getElementById('fjnAsrMetaInfo');
  var fjnMetaTime = document.getElementById('fjnAsrMetaTime');
  var fjnCopyBtn = document.getElementById('fjnAsrCopy');

  var fjnApiUrl = window.location.origin + '/api/asr/recognize';

  var fjnSelectedFile = null;
  var fjnAudioUrl = null;
  var fjnBusy = false;

  var fjnRecorder = null;
  var fjnStream = null;
  var fjnChunks = [];
  var fjnTimerId = null;
  var fjnAutoStopId = null;
  var fjnSeconds = 0;

  // ============ 工具 ============
  function fjnSetStatus(fjnText, fjnType) {
    fjnStatus.className = 'fjn_asr__status' + (fjnType ? ' fjn_' + fjnType : '');
    fjnStatus.textContent = fjnText;
  }

  function fjnFormatSize(fjnBytes) {
    if (fjnBytes < 1024) return fjnBytes + ' B';
    if (fjnBytes < 1024 * 1024) return (fjnBytes / 1024).toFixed(1) + ' KB';
    return (fjnBytes / 1024 / 1024).toFixed(2) + ' MB';
  }

  function fjnFormatDuration(fjnSec) {
    var fjnS = Math.max(0, Math.round(fjnSec));
    var fjnM = Math.floor(fjnS / 60);
    var fjnR = fjnS % 60;
    return (fjnM < 10 ? '0' + fjnM : fjnM) + ':' + (fjnR < 10 ? '0' + fjnR : fjnR);
  }

  function fjnNowText() {
    var fjnD = new Date();
    function fjnPad(fjnN) { return fjnN < 10 ? '0' + fjnN : String(fjnN); }
    return fjnD.getFullYear() + '-' + fjnPad(fjnD.getMonth() + 1) + '-' + fjnPad(fjnD.getDate()) +
      ' ' + fjnPad(fjnD.getHours()) + ':' + fjnPad(fjnD.getMinutes()) + ':' + fjnPad(fjnD.getSeconds());
  }

  function fjnShowEmpty(fjnText) {
    fjnResultEl.innerHTML =
      '<div class="fjn_asr__empty">' +
      '<div class="fjn_asr__empty-icon">📝</div>' +
      '<p></p></div>';
    fjnResultEl.querySelector('p').textContent = fjnText;
    fjnMetaEl.hidden = true;
    fjnCopyBtn.hidden = true;
    fjnModelEl.textContent = '等待识别';
  }

  // ============ 选择 / 清除音频 ============
  function fjnSelectAudio(fjnFile) {
    if (!fjnFile) return;
    if (fjnFile.size > 20 * 1024 * 1024) {
      fjnSetStatus('音频超过 20MB，请压缩后再上传', 'err');
      return;
    }

    fjnSelectedFile = fjnFile;

    if (fjnAudioUrl) URL.revokeObjectURL(fjnAudioUrl);
    fjnAudioUrl = URL.createObjectURL(fjnFile);
    fjnPlayer.src = fjnAudioUrl;
    fjnFileName.textContent = fjnFile.name + '（' + fjnFormatSize(fjnFile.size) + '）';
    fjnFileInfo.hidden = false;
    fjnDropInner.hidden = true;

    fjnSubmitBtn.disabled = false;
    fjnSetStatus('已选择音频，点击「开始识别」', 'ok');
    fjnShowEmpty('点击「开始识别」，查看转写结果。');
  }

  function fjnClearAudio() {
    fjnSelectedFile = null;
    if (fjnAudioUrl) {
      URL.revokeObjectURL(fjnAudioUrl);
      fjnAudioUrl = null;
    }
    fjnPlayer.removeAttribute('src');
    fjnPlayer.load();
    fjnFileInfo.hidden = true;
    fjnDropInner.hidden = false;
    fjnSubmitBtn.disabled = true;
    fjnFileInput.value = '';
    fjnSetStatus('请先录音或选择音频');
    fjnShowEmpty('录音或上传音频后点击「开始识别」，这里会展示转写出的文字。');
  }

  // ============ 录音 ============
  function fjnUpdateTimer() {
    fjnTimer.textContent = fjnFormatDuration(fjnSeconds);
  }

  function fjnStartRecord() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      fjnSetStatus('当前浏览器不支持录音，请改用上传音频', 'err');
      return;
    }

    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (fjnMediaStream) {
      fjnStream = fjnMediaStream;
      fjnChunks = [];

      var fjnMime = '';
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
        fjnMime = 'audio/webm;codecs=opus';
      } else if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/webm')) {
        fjnMime = 'audio/webm';
      } else if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/ogg')) {
        fjnMime = 'audio/ogg';
      }

      fjnRecorder = fjnMime ? new MediaRecorder(fjnMediaStream, { mimeType: fjnMime }) : new MediaRecorder(fjnMediaStream);

      fjnRecorder.ondataavailable = function (fjnE) {
        if (fjnE.data && fjnE.data.size > 0) fjnChunks.push(fjnE.data);
      };

      fjnRecorder.onstop = function () {
        var fjnType = fjnRecorder.mimeType || 'audio/webm';
        var fjnBlob = new Blob(fjnChunks, { type: fjnType });
        var fjnExt = fjnType.indexOf('ogg') !== -1 ? 'ogg' : (fjnType.indexOf('mp4') !== -1 ? 'm4a' : 'webm');
        var fjnName = '录音_' + fjnNowText().replace(/[-: ]/g, '') + '.' + fjnExt;
        var fjnFile = new File([fjnBlob], fjnName, { type: fjnType });
        fjnSelectAudio(fjnFile);
        fjnStopTracks();
      };

      fjnRecorder.start();
      fjnMicBtn.classList.add('fjn_recording');
      fjnMicIcon.textContent = '⏹';
      fjnRecordText.textContent = '正在录音，点击停止并生成音频';
      fjnSeconds = 0;
      fjnUpdateTimer();
      fjnTimerId = setInterval(function () {
        fjnSeconds++;
        fjnUpdateTimer();
      }, 1000);
      fjnSetStatus('录音中…', 'loading');

      // 单段录音最长 60 秒，避免文件过大
      fjnAutoStopId = setTimeout(function () {
        if (fjnRecorder && fjnRecorder.state === 'recording' && fjnSeconds >= 60) {
          fjnStopRecord();
        }
      }, 61000);
    }).catch(function (fjnErr) {
      console.error('[fjn_asr] 录音失败：', fjnErr);
      fjnSetStatus('无法访问麦克风，请检查浏览器权限或改用上传', 'err');
    });
  }

  function fjnStopTracks() {
    if (fjnStream) {
      fjnStream.getTracks().forEach(function (fjnTrack) { fjnTrack.stop(); });
      fjnStream = null;
    }
  }

  function fjnStopRecord() {
    if (fjnTimerId) {
      clearInterval(fjnTimerId);
      fjnTimerId = null;
    }
    if (fjnAutoStopId) {
      clearTimeout(fjnAutoStopId);
      fjnAutoStopId = null;
    }
    if (fjnRecorder && fjnRecorder.state !== 'inactive') {
      fjnRecorder.stop();
    }
    fjnMicBtn.classList.remove('fjn_recording');
    fjnMicIcon.textContent = '🎙';
    fjnRecordText.textContent = '点击麦克风开始录音';
  }

  // ============ 识别 ============
  function fjnRenderLoading() {
    fjnResultEl.innerHTML =
      '<div class="fjn_asr__loading">' +
      '<span class="fjn_dot"></span><span class="fjn_dot"></span><span class="fjn_dot"></span>' +
      '<span>模型正在转写音频…</span></div>';
    fjnModelEl.textContent = '识别中';
    fjnMetaEl.hidden = true;
    fjnCopyBtn.hidden = true;
  }

  function fjnRenderError(fjnMsg) {
    fjnResultEl.innerHTML = '<p class="fjn_asr__error"></p>';
    fjnResultEl.querySelector('p').textContent = fjnMsg;
    fjnModelEl.textContent = '识别失败';
    fjnMetaEl.hidden = true;
    fjnCopyBtn.hidden = true;
  }

  function fjnRenderResult(fjnData) {
    var fjnP = document.createElement('p');
    fjnP.className = 'fjn_asr__text';
    fjnP.textContent = fjnData.text;
    fjnResultEl.innerHTML = '';
    fjnResultEl.appendChild(fjnP);

    fjnModelEl.textContent = fjnData.model || '语音识别模型';
    var fjnInfo = '音频：' + fjnData.audio.name + ' · ' + fjnFormatSize(fjnData.audio.size);
    if (typeof fjnData.duration === 'number') {
      fjnInfo += ' · 时长 ' + fjnFormatDuration(fjnData.duration);
    }
    fjnMetaInfo.textContent = fjnInfo;
    fjnMetaTime.textContent = '识别时间：' + fjnNowText();
    fjnMetaEl.hidden = false;
    fjnCopyBtn.hidden = false;
  }

  async function fjnRecognize() {
    if (!fjnSelectedFile || fjnBusy) return;

    fjnBusy = true;
    fjnSubmitBtn.disabled = true;
    fjnSubmitBtn.textContent = '识别中…';
    fjnSetStatus('正在上传并转写，请稍候…', 'loading');
    fjnRenderLoading();

    var fjnForm = new FormData();
    fjnForm.append('audio', fjnSelectedFile);

    try {
      var fjnResp = await fetch(fjnApiUrl, { method: 'POST', body: fjnForm });
      var fjnJson = await fjnResp.json();
      console.log('[fjn_asr] 服务器返回：', fjnJson);

      if (fjnJson.code === 0 && fjnJson.data) {
        fjnRenderResult(fjnJson.data);
        fjnSetStatus('识别完成', 'ok');
      } else {
        console.error('[fjn_asr] 识别失败：', fjnJson.msg);
        fjnRenderError(fjnJson.msg || '识别失败，请稍后再试');
        fjnSetStatus('识别失败：' + (fjnJson.msg || '未知错误'), 'err');
      }
    } catch (fjnErr) {
      console.error('[fjn_asr] 请求异常：', fjnErr);
      fjnRenderError('网络或服务异常，请检查后端是否已启动（端口 8623）');
      fjnSetStatus('请求异常，请稍后再试', 'err');
    } finally {
      fjnBusy = false;
      fjnSubmitBtn.disabled = !fjnSelectedFile;
      fjnSubmitBtn.textContent = '开始识别';
    }
  }

  // ============ 事件绑定 ============
  fjnMicBtn.addEventListener('click', function () {
    if (fjnRecorder && fjnRecorder.state === 'recording') {
      fjnStopRecord();
    } else {
      fjnStartRecord();
    }
  });

  fjnBrowseBtn.addEventListener('click', function () { fjnFileInput.click(); });
  fjnDrop.addEventListener('click', function (fjnE) {
    if (fjnE.target === fjnDrop || fjnE.target === fjnDropInner) fjnFileInput.click();
  });

  fjnFileInput.addEventListener('change', function () {
    fjnSelectAudio(fjnFileInput.files && fjnFileInput.files[0]);
  });

  ['dragenter', 'dragover'].forEach(function (fjnEvt) {
    fjnDrop.addEventListener(fjnEvt, function (fjnE) {
      fjnE.preventDefault();
      fjnDrop.classList.add('fjn_dragover');
    });
  });
  ['dragleave', 'drop'].forEach(function (fjnEvt) {
    fjnDrop.addEventListener(fjnEvt, function (fjnE) {
      fjnE.preventDefault();
      fjnDrop.classList.remove('fjn_dragover');
    });
  });
  fjnDrop.addEventListener('drop', function (fjnE) {
    var fjnFiles = fjnE.dataTransfer && fjnE.dataTransfer.files;
    if (fjnFiles && fjnFiles.length) fjnSelectAudio(fjnFiles[0]);
  });

  fjnRemoveBtn.addEventListener('click', function (fjnE) {
    fjnE.stopPropagation();
    fjnClearAudio();
  });
  fjnPlayer.addEventListener('click', function (fjnE) { fjnE.stopPropagation(); });

  fjnSubmitBtn.addEventListener('click', fjnRecognize);

  fjnCopyBtn.addEventListener('click', function () {
    var fjnTextEl = fjnResultEl.querySelector('.fjn_asr__text');
    if (!fjnTextEl) return;
    navigator.clipboard.writeText(fjnTextEl.textContent).then(function () {
      fjnCopyBtn.textContent = '已复制';
      setTimeout(function () { fjnCopyBtn.textContent = '复制文本'; }, 1600);
    }).catch(function (fjnErr) {
      console.error('[fjn_asr] 复制失败：', fjnErr);
      fjnSetStatus('复制失败，请手动选择文本', 'err');
    });
  });
})();
