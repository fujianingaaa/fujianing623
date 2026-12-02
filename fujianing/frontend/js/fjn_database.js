/**
 * 姓名：付佳宁 | 学号：24002120623 |
 * 时间：2026-11-20 | 大模型：DeepSeek-V4.1-Flash
 * 说明：数据库连接页交互，调用后台接口校验 MySQL 账号密码
 */
(function () {
  'use strict';

  var fjnForm = document.getElementById('fjnDbForm');
  var fjnUserInput = document.getElementById('fjnDbUser');
  var fjnPasswordInput = document.getElementById('fjnDbPassword');
  var fjnSubmitButton = document.getElementById('fjnDbSubmit');
  var fjnMessageBox = document.getElementById('fjnDbMessage');
  var fjnMessageText = document.getElementById('fjnDbMessageText');
  var fjnMessageDetail = document.getElementById('fjnDbMessageDetail');

  if (!fjnForm) {
    console.error('[fjn_database] 未找到表单容器 fjnDbForm');
    return;
  }

  /**
   * 渲染连接结果
   * @param {string} fjnType ok | error | idle
   * @param {string} fjnText 提示文案
   * @param {object|null} fjnData 连接成功时的附加信息
   */
  function fjnShowMessage(fjnType, fjnText, fjnData) {
    fjnMessageBox.className = 'fjn_message' + (fjnType === 'idle' ? '' : ' fjn_message--' + fjnType);
    fjnMessageText.textContent = fjnText;
    fjnMessageDetail.innerHTML = '';

    if (!fjnData) {
      return;
    }

    var fjnItems = [
      '用户：' + fjnData.user,
      '主机：' + fjnData.host,
      'MySQL 版本：' + fjnData.version,
      '当前数据库：' + (fjnData.database || '未选择')
    ];

    for (var fjnI = 0; fjnI < fjnItems.length; fjnI++) {
      var fjnItem = document.createElement('li');
      fjnItem.textContent = fjnItems[fjnI];
      fjnMessageDetail.appendChild(fjnItem);
    }
  }

  function fjnSetLoading(fjnLoading) {
    fjnSubmitButton.disabled = fjnLoading;
    fjnSubmitButton.textContent = fjnLoading ? '连接中…' : '连接数据库';
  }

  fjnForm.addEventListener('submit', function (fjnEvent) {
    fjnEvent.preventDefault();

    var fjnPayload = {
      user: fjnUserInput.value.trim(),
      password: fjnPasswordInput.value
    };

    if (!fjnPayload.user) {
      fjnShowMessage('error', '请输入数据库用户名', null);
      console.error('[fjn_database] 用户名为空，已阻止请求');
      return;
    }

    fjnSetLoading(true);
    fjnShowMessage('idle', '正在连接数据库，请稍候…', null);

    fetch('/api/db/connect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fjnPayload)
    })
      .then(function (fjnResponse) {
        return fjnResponse.json();
      })
      .then(function (fjnResult) {
        console.log('[fjn_database] 接口响应：', fjnResult);
        if (fjnResult.code === 0) {
          fjnShowMessage('ok', fjnResult.msg, fjnResult.data);
        } else {
          console.error('[fjn_database] 连接失败：', fjnResult.msg);
          fjnShowMessage('error', fjnResult.msg, null);
        }
      })
      .catch(function (fjnError) {
        console.error('[fjn_database] 请求异常：', fjnError);
        fjnShowMessage('error', '网络请求失败，请确认后台服务已启动（端口 8623）', null);
      })
      .finally(function () {
        fjnSetLoading(false);
      });
  });

  console.log('[fjn_database] 数据库连接页已就绪');
})();
