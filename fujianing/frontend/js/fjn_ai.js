/**
 * 姓名：付佳宁 | 学号：24002120623 |
 * 时间：2026-11-25 | 大模型：DeepSeek-V4.1-Flash
 * 说明：AI 聊天页交互，维护消息历史，fetch 调用 POST /api/ai/chat
 */
(function () {
  'use strict';

  var fjnInput = document.getElementById('fjnChatInput');
  var fjnSendBtn = document.getElementById('fjnChatSend');
  var fjnMessages = document.getElementById('fjnChatMessages');
  var fjnClear = document.getElementById('fjnChatClear');
  var fjnStatus = document.getElementById('fjnChatStatus');

  if (!fjnInput || !fjnSendBtn || !fjnMessages) {
    console.error('[fjn_ai] 聊天页面关键元素缺失');
    return;
  }

  // 消息历史（仅 user + ai，用于多轮上下文）
  var fjnHistory = [];
  var fjnBusy = false;

  var fjnApiUrl = window.location.origin + '/api/ai/chat';

  /** 追加一条消息气泡 */
  function fjnAppendMsg(fjnRole, fjnText) {
    var fjnDiv = document.createElement('div');
    fjnDiv.className = 'fjn_msg fjn_msg--' + fjnRole;
    var fjnBubble = document.createElement('div');
    fjnBubble.className = 'fjn_msg__bubble';
    fjnBubble.textContent = fjnText;
    fjnDiv.appendChild(fjnBubble);
    fjnMessages.appendChild(fjnDiv);
    fjnMessages.scrollTop = fjnMessages.scrollHeight;
    return fjnDiv;
  }

  /** 追加 loading 气泡并返回，用于后续替换 */
  function fjnAppendLoading() {
    var fjnDiv = document.createElement('div');
    fjnDiv.className = 'fjn_msg fjn_msg--ai fjn_msg--loading';
    var fjnBubble = document.createElement('div');
    fjnBubble.className = 'fjn_msg__bubble';
    fjnBubble.innerHTML =
      '<span class="fjn_dot"></span><span class="fjn_dot"></span><span class="fjn_dot"></span>';
    fjnDiv.appendChild(fjnBubble);
    fjnMessages.appendChild(fjnDiv);
    fjnMessages.scrollTop = fjnMessages.scrollHeight;
    return fjnDiv;
  }

  function fjnSetStatus(fjnText) {
    if (fjnStatus) fjnStatus.textContent = fjnText;
  }

  /** 发送消息 */
  async function fjnSend() {
    if (fjnBusy) return;
    var fjnText = fjnInput.value.trim();
    if (!fjnText) return;

    fjnBusy = true;
    fjnSendBtn.disabled = true;
    fjnInput.value = '';
    fjnSetStatus('AI 思考中…');

    fjnAppendMsg('user', fjnText);
    fjnHistory.push({ role: 'user', content: fjnText });

    var fjnLoading = fjnAppendLoading();

    try {
      var fjnResp = await fetch(fjnApiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: fjnHistory.slice() })
      });
      var fjnResult = await fjnResp.json();
      console.log('[fjn_ai] 接口返回：', fjnResult);

      // 移除 loading 气泡
      fjnLoading.remove();

      if (fjnResult.code === 0 && fjnResult.data) {
        var fjnReply = fjnResult.data.reply;
        fjnAppendMsg('ai', fjnReply);
        fjnHistory.push({ role: 'assistant', content: fjnReply });
        fjnSetStatus('就绪');
      } else {
        fjnAppendMsg('ai', '❌ ' + (fjnResult.msg || 'AI 返回异常'));
        fjnSetStatus('出错');
      }
    } catch (fjnErr) {
      console.error('[fjn_ai] 请求异常：', fjnErr);
      fjnLoading.remove();
      fjnAppendMsg('ai', '❌ 网络请求失败，请确认后台服务已启动（端口 8623）');
      fjnSetStatus('出错');
    } finally {
      fjnBusy = false;
      fjnSendBtn.disabled = false;
      fjnInput.focus();
    }
  }

  fjnSendBtn.addEventListener('click', fjnSend);

  fjnInput.addEventListener('keydown', function (fjnEv) {
    if (fjnEv.key === 'Enter' && !fjnEv.shiftKey) {
      fjnEv.preventDefault();
      fjnSend();
    }
  });

  if (fjnClear) {
    fjnClear.addEventListener('click', function () {
      fjnHistory = [];
      fjnMessages.innerHTML = '';
      fjnAppendMsg('ai', '对话已清空，有什么可以帮你的？');
      fjnSetStatus('已清空');
    });
  }

  fjnInput.focus();
})();
