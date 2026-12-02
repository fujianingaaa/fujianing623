/**
 * 姓名：付佳宁 | 学号：24002120623 |
 * 时间：2026-11-25 | 大模型：DeepSeek-V4.1-Flash
 * 说明：知识库 RAG 页面交互
 */
(function () {
  'use strict';

  // ============ DOM ============
  var fjnDrop = document.getElementById('fjnKbDrop');
  var fjnFileInput = document.getElementById('fjnKbFile');
  var fjnBrowseBtn = document.getElementById('fjnKbBrowse');
  var fjnUploadStatus = document.getElementById('fjnKbUploadStatus');
  var fjnListEl = document.getElementById('fjnKbList');
  var fjnTotalEl = document.getElementById('fjnKbTotal');
  var fjnRefreshBtn = document.getElementById('fjnKbRefresh');
  var fjnMessages = document.getElementById('fjnKbMessages');
  var fjnInput = document.getElementById('fjnKbInput');
  var fjnSendBtn = document.getElementById('fjnKbSend');
  var fjnStatus = document.getElementById('fjnKbStatus');

  // ============ API ============
  var fjnOrig = window.location.origin;
  var fjnApi = {
    upload: fjnOrig + '/api/kb/upload',
    list: fjnOrig + '/api/kb/files',
    del: function (fjnId) { return fjnOrig + '/api/kb/files/' + fjnId; },
    ask: fjnOrig + '/api/kb/ask'
  };

  // ============ 工具 ============
  function fjnSetUploadStatus(fjnText, fjnType) {
    fjnUploadStatus.className = 'fjn_kb__upload-status' + (fjnType ? ' fjn_' + fjnType : '');
    fjnUploadStatus.textContent = fjnText;
  }

  function fjnFormatSize(fjnBytes) {
    if (fjnBytes < 1024) return fjnBytes + ' B';
    if (fjnBytes < 1024 * 1024) return (fjnBytes / 1024).toFixed(1) + ' KB';
    return (fjnBytes / 1024 / 1024).toFixed(1) + ' MB';
  }

  function fjnExtIcon(fjnExt) { return 'fjn_ext-' + (fjnExt || 'txt'); }

  function fjnAppendMsg(fjnRole, fjnText, fjnSources) {
    var fjnDiv = document.createElement('div');
    fjnDiv.className = 'fjn_msg fjn_msg--' + fjnRole;
    var fjnBubble = document.createElement('div');
    fjnBubble.className = 'fjn_msg__bubble' + (fjnRole === 'ai' ? ' fjn_msg__bubble--kb' : '');
    fjnBubble.textContent = fjnText;
    fjnDiv.appendChild(fjnBubble);

    // 追加来源标签（仅 AI 有）
    if (fjnRole === 'ai' && fjnSources && fjnSources.length) {
      var fjnSrcDiv = document.createElement('div');
      fjnSrcDiv.className = 'fjn_kb__sources';
      var fjnSeen = {};
      fjnSources.forEach(function (s) {
        if (fjnSeen[s.file_name]) return;
        fjnSeen[s.file_name] = true;
        var tag = document.createElement('span');
        tag.className = 'fjn_kb__source-tag';
        tag.textContent = '📄 ' + s.file_name;
        fjnSrcDiv.appendChild(tag);
      });
      fjnDiv.appendChild(fjnSrcDiv);
    }

    fjnMessages.appendChild(fjnDiv);
    fjnMessages.scrollTop = fjnMessages.scrollHeight;
    return fjnDiv;
  }

  function fjnAppendLoading() {
    var fjnDiv = document.createElement('div');
    fjnDiv.className = 'fjn_msg fjn_msg--ai fjn_msg--loading';
    var fjnBubble = document.createElement('div');
    fjnBubble.className = 'fjn_msg__bubble fjn_msg__bubble--kb';
    fjnBubble.innerHTML =
      '<span class="fjn_dot"></span><span class="fjn_dot"></span><span class="fjn_dot"></span>';
    fjnDiv.appendChild(fjnBubble);
    fjnMessages.appendChild(fjnDiv);
    fjnMessages.scrollTop = fjnMessages.scrollHeight;
    return fjnDiv;
  }

  function fjnSetStatus(fjnText) { if (fjnStatus) fjnStatus.textContent = fjnText; }

  // ============ 文件列表 ============
  async function fjnLoadList() {
    fjnListEl.innerHTML = '';
    fjnTotalEl.textContent = '0';
    try {
      var fjnResp = await fetch(fjnApi.list);
      var fjnResult = await fjnResp.json();
      console.log('[fjn_kb] 文件列表：', fjnResult);
      if (fjnResult.code !== 0) { throw new Error(fjnResult.msg); }
      var fjnList = (fjnResult.data && fjnResult.data.list) || [];
      fjnTotalEl.textContent = fjnList.length;

      if (!fjnList.length) {
        var fjnEmpty = document.createElement('li');
        fjnEmpty.className = 'fjn_kb__empty';
        fjnEmpty.textContent = '暂无文件，请上传后开始构建知识库';
        fjnListEl.appendChild(fjnEmpty);
        return;
      }

      fjnList.forEach(function (f) {
        var li = document.createElement('li');
        li.className = 'fjn_kb__item';
        li.innerHTML =
          '<div class="fjn_kb__item-icon ' + fjnExtIcon(f.file_ext) + '">' + (f.file_ext || '?').toUpperCase() + '</div>' +
          '<div class="fjn_kb__item-info">' +
            '<div class="fjn_kb__item-name" title="' + f.original_name + '">' + f.original_name + '</div>' +
            '<div class="fjn_kb__item-meta">' +
              fjnFormatSize(f.file_size) + ' · ' + f.chunk_count + '块 · ' + (f.create_time || '') +
              (f.status === 'error' ? ' <span class="fjn_kb__item-status fjn_st-error">失败</span>' :
                                     '<span class="fjn_kb__item-status fjn_st-done">完成</span>') +
            '</div>' +
          '</div>' +
          '<button class="fjn_kb__item-del" data-id="' + f.id + '" title="删除">🗑</button>';
        fjnListEl.appendChild(li);
      });

      // 删除按钮事件
      fjnListEl.querySelectorAll('.fjn_kb__item-del').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var fjnId = parseInt(this.getAttribute('data-id'), 10);
          fjnDeleteFile(fjnId);
        });
      });
    } catch (e) {
      console.error('[fjn_kb] 列表加载失败：', e);
      fjnListEl.innerHTML = '<li class="fjn_kb__empty">列表加载失败，请刷新重试</li>';
    }
  }

  async function fjnDeleteFile(fjnId) {
    if (!confirm('确认删除该文件？关联的分块会一并清除')) return;
    try {
      var r = await fetch(fjnApi.del(fjnId), { method: 'DELETE' });
      var j = await r.json();
      console.log('[fjn_kb] 删除：', j);
      if (j.code === 0) { fjnLoadList(); }
      else { alert('删除失败：' + j.msg); }
    } catch (e) { alert('删除请求失败'); }
  }

  // ============ 上传 ============
  function fjnHandleFile(fjnFile) {
    if (!fjnFile) return;
    var fjnAllow = ['docx', 'pptx', 'pdf', 'txt', 'md'];
    var fjnExt = fjnFile.name.split('.').pop().toLowerCase();
    if (fjnAllow.indexOf(fjnExt) === -1) {
      fjnSetUploadStatus('不支持的格式：.' + fjnExt, 'err');
      return;
    }
    if (fjnFile.size > 20 * 1024 * 1024) {
      fjnSetUploadStatus('文件超过 20MB', 'err');
      return;
    }

    fjnSetUploadStatus('上传并解析中…', 'loading');
    var fjnFd = new FormData();
    fjnFd.append('file', fjnFile);

    fetch(fjnApi.upload, { method: 'POST', body: fjnFd })
      .then(function (fjnR) { return fjnR.json(); })
      .then(function (fjnJ) {
        console.log('[fjn_kb] 上传返回：', fjnJ);
        if (fjnJ.code === 0 && fjnJ.data) {
          fjnSetUploadStatus('✅ 成功：' + fjnJ.data.original_name + ' → ' + fjnJ.data.chunk_count + ' 块', 'ok');
          fjnLoadList();
        } else {
          fjnSetUploadStatus('❌ ' + (fjnJ.msg || '上传失败'), 'err');
        }
      })
      .catch(function (e) {
        console.error('[fjn_kb] 上传异常：', e);
        fjnSetUploadStatus('❌ 网络错误', 'err');
      });
  }

  fjnBrowseBtn.addEventListener('click', function () { fjnFileInput.click(); });
  fjnFileInput.addEventListener('change', function (e) {
    if (e.target.files[0]) fjnHandleFile(e.target.files[0]);
    e.target.value = ''; // 允许重选同名文件
  });

  // 拖拽
  ['dragenter', 'dragover'].forEach(function (evt) {
    fjnDrop.addEventListener(evt, function (e) {
      e.preventDefault(); e.stopPropagation();
      fjnDrop.classList.add('fjn_dragover');
    });
  });
  ['dragleave', 'drop'].forEach(function (evt) {
    fjnDrop.addEventListener(evt, function (e) {
      e.preventDefault(); e.stopPropagation();
      fjnDrop.classList.remove('fjn_dragover');
    });
  });
  fjnDrop.addEventListener('drop', function (e) {
    if (e.dataTransfer.files.length) fjnHandleFile(e.dataTransfer.files[0]);
  });

  fjnRefreshBtn.addEventListener('click', fjnLoadList);

  // ============ RAG 问答 ============
  var fjnBusy = false;

  async function fjnAsk() {
    if (fjnBusy) return;
    var fjnQ = fjnInput.value.trim();
    if (!fjnQ) return;

    fjnBusy = true;
    fjnSendBtn.disabled = true;
    fjnInput.value = '';
    fjnSetStatus('AI 检索 + 生成中…');

    fjnAppendMsg('user', fjnQ);
    var fjnLoading = fjnAppendLoading();

    try {
      var fjnResp = await fetch(fjnApi.ask, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: fjnQ })
      });
      var fjnResult = await fjnResp.json();
      console.log('[fjn_kb] RAG 返回：', fjnResult);

      fjnLoading.remove();

      if (fjnResult.code === 0 && fjnResult.data) {
        fjnAppendMsg('ai', fjnResult.data.reply, fjnResult.data.retrieved_chunks);
        fjnSetStatus('就绪');
      } else {
        fjnAppendMsg('ai', '❌ ' + (fjnResult.msg || '问答失败'));
        fjnSetStatus('出错');
      }
    } catch (e) {
      console.error('[fjn_kb] RAG 请求异常：', e);
      fjnLoading.remove();
      fjnAppendMsg('ai', '❌ 网络请求失败，请确认后台服务已启动（端口 8623）');
      fjnSetStatus('出错');
    } finally {
      fjnBusy = false;
      fjnSendBtn.disabled = false;
      fjnInput.focus();
    }
  }

  fjnSendBtn.addEventListener('click', fjnAsk);
  fjnInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); fjnAsk(); }
  });

  // 初始化
  fjnLoadList();
})();
