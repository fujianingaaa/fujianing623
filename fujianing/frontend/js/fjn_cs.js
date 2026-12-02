/**
 * 姓名：付佳宁 | 学号：24002120623 |
 * 时间：2026-11-25 | 大模型：DeepSeek-V4.1-Flash
 * 说明：在线客服页交互，fetch 调用 POST /api/cs/chat
 */
(function () {
  'use strict';

  var fjnInput = document.getElementById('fjnCsInput');
  var fjnSendBtn = document.getElementById('fjnCsSend');
  var fjnMessages = document.getElementById('fjnCsMessages');
  var fjnStatus = document.getElementById('fjnCsStatus');
  var fjnHuman = document.getElementById('fjnCsHuman');
  var fjnQuickChips = document.querySelectorAll('.fjn_cs__chip');

  if (!fjnInput || !fjnSendBtn || !fjnMessages) {
    console.error('[fjn_cs] 客服页面关键元素缺失');
    return;
  }

  var fjnHistory = [];
  var fjnBusy = false;
  var fjnApiUrl = window.location.origin + '/api/cs/chat';

  /** 追加消息气泡 */
  function fjnAppendMsg(fjnRole, fjnText) {
    var fjnDiv = document.createElement('div');
    fjnDiv.className = 'fjn_msg fjn_msg--' + fjnRole;
    var fjnBubble = document.createElement('div');
    fjnBubble.className = 'fjn_msg__bubble' + (fjnRole === 'ai' ? ' fjn_msg__bubble--cs' : '');
    fjnBubble.textContent = fjnText;
    fjnDiv.appendChild(fjnBubble);
    fjnMessages.appendChild(fjnDiv);
    fjnMessages.scrollTop = fjnMessages.scrollHeight;
    return fjnDiv;
  }

  /** 追加 loading 气泡 */
  function fjnAppendLoading() {
    var fjnDiv = document.createElement('div');
    fjnDiv.className = 'fjn_msg fjn_msg--ai fjn_msg--loading';
    var fjnBubble = document.createElement('div');
    fjnBubble.className = 'fjn_msg__bubble fjn_msg__bubble--cs';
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
  async function fjnSend(fjnText) {
    if (fjnBusy) return;
    fjnText = fjnText || fjnInput.value.trim();
    if (!fjnText) return;

    fjnBusy = true;
    fjnSendBtn.disabled = true;
    fjnInput.value = '';
    fjnSetStatus('客服思考中…');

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
      console.log('[fjn_cs] 接口返回：', fjnResult);

      fjnLoading.remove();

      if (fjnResult.code === 0 && fjnResult.data) {
        var fjnReply = fjnResult.data.reply;
        fjnAppendMsg('ai', fjnReply);
        fjnHistory.push({ role: 'assistant', content: fjnReply });
        fjnSetStatus('就绪');
      } else {
        fjnAppendMsg('ai', '❌ ' + (fjnResult.msg || '客服返回异常'));
        fjnSetStatus('出错');
      }
    } catch (fjnErr) {
      console.error('[fjn_cs] 请求异常：', fjnErr);
      fjnLoading.remove();
      fjnAppendMsg('ai', '❌ 网络请求失败，请确认后台服务已启动（端口 8623）');
      fjnSetStatus('出错');
    } finally {
      fjnBusy = false;
      fjnSendBtn.disabled = false;
      fjnInput.focus();
    }
  }

  fjnSendBtn.addEventListener('click', function () { fjnSend(); });

  fjnInput.addEventListener('keydown', function (fjnEv) {
    if (fjnEv.key === 'Enter' && !fjnEv.shiftKey) {
      fjnEv.preventDefault();
      fjnSend();
    }
  });

  // 快捷问题 chip
  for (var fjnI = 0; fjnI < fjnQuickChips.length; fjnI++) {
    fjnQuickChips[fjnI].addEventListener('click', function () {
      if (fjnBusy) return;
      var fjnQ = this.getAttribute('data-q');
      // 移除快捷问题行（用户发送后不再显示）
      var fjnQuickLine = document.querySelector('.fjn_cs__quick');
      if (fjnQuickLine) fjnQuickLine.remove();
      fjnSend(fjnQ);
    });
  }

  // 转人工
  if (fjnHuman) {
    fjnHuman.addEventListener('click', function () {
      fjnAppendMsg('user', '我想联系人工客服');
      fjnHistory.push({ role: 'user', content: '我想联系人工客服' });
      fjnAppendMsg('ai',
        '好的，正在为您转接人工客服 📞\n\n' +
        '• 客服热线：400-800-0000（工作日 9:00-21:00）\n' +
        '• 邮箱：support@example.com\n' +
        '• 在线排队：请稍候，当前前方还有 2 位...\n\n' +
        '您也可以继续向我提问常见问题，我会尽力帮您快速解决 💪'
      );
      fjnHistory.push({
        role: 'assistant',
        content: '已提供人工客服联系方式'
      });
    });
  }

  fjnInput.focus();
})();
