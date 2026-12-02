/**
 * 姓名：付佳宁 | 学号：24002120623 |
 * 时间：2026-11-25 | 大模型：DeepSeek-V4.1-Flash
 * 说明：图像识别页面交互，上传图片调用 /api/vision/recognize 并渲染描述
 */
(function () {
  'use strict';

  // ============ DOM ============
  var fjnDrop = document.getElementById('fjnVisionDrop');
  var fjnFileInput = document.getElementById('fjnVisionFile');
  var fjnBrowseBtn = document.getElementById('fjnVisionBrowse');
  var fjnDropInner = document.getElementById('fjnVisionDropInner');
  var fjnPreview = document.getElementById('fjnVisionPreview');
  var fjnPreviewImg = document.getElementById('fjnVisionImg');
  var fjnRemoveBtn = document.getElementById('fjnVisionRemove');
  var fjnPrompt = document.getElementById('fjnVisionPrompt');
  var fjnSubmitBtn = document.getElementById('fjnVisionSubmit');
  var fjnStatus = document.getElementById('fjnVisionStatus');
  var fjnResultEl = document.getElementById('fjnVisionResult');
  var fjnModelEl = document.getElementById('fjnVisionModel');
  var fjnMetaEl = document.getElementById('fjnVisionMeta');
  var fjnMetaSize = document.getElementById('fjnVisionMetaSize');
  var fjnMetaTime = document.getElementById('fjnVisionMetaTime');

  var fjnApiUrl = window.location.origin + '/api/vision/recognize';
  var fjnSelectedFile = null;
  var fjnPreviewUrl = null;
  var fjnBusy = false;

  // ============ 工具 ============
  function fjnSetStatus(fjnText, fjnType) {
    fjnStatus.className = 'fjn_vision__status' + (fjnType ? ' fjn_' + fjnType : '');
    fjnStatus.textContent = fjnText;
  }

  function fjnFormatSize(fjnBytes) {
    if (fjnBytes < 1024) return fjnBytes + ' B';
    if (fjnBytes < 1024 * 1024) return (fjnBytes / 1024).toFixed(1) + ' KB';
    return (fjnBytes / 1024 / 1024).toFixed(2) + ' MB';
  }

  function fjnNowText() {
    var fjnD = new Date();
    function fjnPad(fjnN) { return fjnN < 10 ? '0' + fjnN : String(fjnN); }
    return fjnD.getFullYear() + '-' + fjnPad(fjnD.getMonth() + 1) + '-' + fjnPad(fjnD.getDate()) +
      ' ' + fjnPad(fjnD.getHours()) + ':' + fjnPad(fjnD.getMinutes()) + ':' + fjnPad(fjnD.getSeconds());
  }

  function fjnShowEmpty(fjnText) {
    fjnResultEl.innerHTML =
      '<div class="fjn_vision__empty">' +
      '<div class="fjn_vision__empty-icon">🔍</div>' +
      '<p></p></div>';
    fjnResultEl.querySelector('p').textContent = fjnText;
    fjnMetaEl.hidden = true;
    fjnModelEl.textContent = '等待识别';
  }

  // ============ 选择图片 ============
  function fjnSelectFile(fjnFile) {
    if (!fjnFile) return;

    if (!/^image\//.test(fjnFile.type)) {
      fjnSetStatus('请选择图片文件', 'err');
      return;
    }
    if (fjnFile.size > 10 * 1024 * 1024) {
      fjnSetStatus('图片超过 10MB，请压缩后再上传', 'err');
      return;
    }

    fjnSelectedFile = fjnFile;

    if (fjnPreviewUrl) URL.revokeObjectURL(fjnPreviewUrl);
    fjnPreviewUrl = URL.createObjectURL(fjnFile);
    fjnPreviewImg.src = fjnPreviewUrl;
    fjnPreview.hidden = false;
    fjnDropInner.hidden = true;

    fjnSubmitBtn.disabled = false;
    fjnSetStatus('已选择：' + fjnFile.name + '（' + fjnFormatSize(fjnFile.size) + '）', 'ok');
    fjnShowEmpty('点击「开始识别」，查看该图片的描述。');
  }

  function fjnClearFile() {
    fjnSelectedFile = null;
    if (fjnPreviewUrl) {
      URL.revokeObjectURL(fjnPreviewUrl);
      fjnPreviewUrl = null;
    }
    fjnPreviewImg.removeAttribute('src');
    fjnPreview.hidden = true;
    fjnDropInner.hidden = false;
    fjnSubmitBtn.disabled = true;
    fjnFileInput.value = '';
    fjnSetStatus('请先选择一张图片');
    fjnShowEmpty('上传图片并点击「开始识别」，这里会展示模型返回的描述。');
  }

  // ============ 识别 ============
  function fjnRenderLoading() {
    fjnResultEl.innerHTML =
      '<div class="fjn_vision__loading">' +
      '<span class="fjn_dot"></span><span class="fjn_dot"></span><span class="fjn_dot"></span>' +
      '<span>模型正在分析图片…</span></div>';
    fjnModelEl.textContent = '识别中';
    fjnMetaEl.hidden = true;
  }

  function fjnRenderError(fjnMsg) {
    fjnResultEl.innerHTML = '<p class="fjn_vision__error"></p>';
    fjnResultEl.querySelector('p').textContent = fjnMsg;
    fjnModelEl.textContent = '识别失败';
    fjnMetaEl.hidden = true;
  }

  function fjnRenderResult(fjnData) {
    var fjnP = document.createElement('p');
    fjnP.className = 'fjn_vision__text';
    fjnP.textContent = fjnData.description;
    fjnResultEl.innerHTML = '';
    fjnResultEl.appendChild(fjnP);

    fjnModelEl.textContent = fjnData.model || '视觉模型';
    fjnMetaSize.textContent = '图片：' + fjnData.image.name + ' · ' + fjnFormatSize(fjnData.image.size);
    fjnMetaTime.textContent = '识别时间：' + fjnNowText();
    fjnMetaEl.hidden = false;
  }

  async function fjnRecognize() {
    if (!fjnSelectedFile || fjnBusy) return;

    fjnBusy = true;
    fjnSubmitBtn.disabled = true;
    fjnSubmitBtn.textContent = '识别中…';
    fjnSetStatus('正在上传并请求视觉模型，请稍候…', 'loading');
    fjnRenderLoading();

    var fjnForm = new FormData();
    fjnForm.append('image', fjnSelectedFile);
    var fjnUserPrompt = fjnPrompt.value.trim();
    if (fjnUserPrompt) fjnForm.append('prompt', fjnUserPrompt);

    try {
      var fjnResp = await fetch(fjnApiUrl, { method: 'POST', body: fjnForm });
      var fjnJson = await fjnResp.json();
      console.log('[fjn_vision] 服务器返回：', fjnJson);

      if (fjnJson.code === 0 && fjnJson.data) {
        fjnRenderResult(fjnJson.data);
        fjnSetStatus('识别完成', 'ok');
      } else {
        console.error('[fjn_vision] 识别失败：', fjnJson.msg);
        fjnRenderError(fjnJson.msg || '识别失败，请稍后再试');
        fjnSetStatus('识别失败：' + (fjnJson.msg || '未知错误'), 'err');
      }
    } catch (fjnErr) {
      console.error('[fjn_vision] 请求异常：', fjnErr);
      fjnRenderError('网络或服务异常，请检查后端是否已启动（端口 8623）');
      fjnSetStatus('请求异常，请稍后再试', 'err');
    } finally {
      fjnBusy = false;
      fjnSubmitBtn.disabled = !fjnSelectedFile;
      fjnSubmitBtn.textContent = '开始识别';
    }
  }

  // ============ 事件绑定 ============
  fjnBrowseBtn.addEventListener('click', function () { fjnFileInput.click(); });
  fjnDrop.addEventListener('click', function (fjnE) {
    // 点空白区域也可触发选择，但避免点击预览图/按钮时重复触发
    if (fjnE.target === fjnDrop || fjnE.target === fjnDropInner) fjnFileInput.click();
  });

  fjnFileInput.addEventListener('change', function () {
    fjnSelectFile(fjnFileInput.files && fjnFileInput.files[0]);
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
    if (fjnFiles && fjnFiles.length) fjnSelectFile(fjnFiles[0]);
  });

  fjnRemoveBtn.addEventListener('click', function (fjnE) {
    fjnE.stopPropagation();
    fjnClearFile();
  });
  fjnPreviewImg.addEventListener('click', function (fjnE) { fjnE.stopPropagation(); });

  fjnSubmitBtn.addEventListener('click', fjnRecognize);
})();
