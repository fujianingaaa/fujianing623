/**
 * 姓名：付佳宁 | 学号：24002120623 |
 * 时间：2026-11-20 | 大模型：DeepSeek-V4.1-Flash
 * 说明：科技新闻列表页交互，fetch 调用 GET /api/news 并渲染列表
 */
(function () {
  'use strict';

  var fjnNewsApi = document.getElementById('fjnNewsApi');
  var fjnNewsCount = document.getElementById('fjnNewsCount');
  var fjnNewsList = document.getElementById('fjnNewsList');
  var fjnNewsState = document.getElementById('fjnNewsState');

  if (!fjnNewsList) {
    console.error('[fjn_news] 未找到新闻列表容器 fjnNewsList');
    return;
  }

  var fjnApiUrl = window.location.origin + '/api/news';
  if (fjnNewsApi) {
    fjnNewsApi.textContent = 'GET ' + fjnApiUrl;
  }

  /**
   * 渲染单条新闻
   * @param {object} fjnItem 新闻数据
   * @returns {HTMLElement} 列表项
   */
  function fjnCreateNewsItem(fjnItem) {
    var fjnLi = document.createElement('li');
    fjnLi.className = 'fjn_news__item';

    var fjnHead = document.createElement('div');
    fjnHead.className = 'fjn_news__head';

    var fjnTitle = document.createElement('h2');
    fjnTitle.className = 'fjn_news__title';
    fjnTitle.textContent = fjnItem.title;

    var fjnTime = document.createElement('time');
    fjnTime.className = 'fjn_news__time';
    fjnTime.textContent = fjnItem.publish_time;

    var fjnSummary = document.createElement('p');
    fjnSummary.className = 'fjn_news__summary';
    fjnSummary.textContent = fjnItem.summary;

    var fjnMeta = document.createElement('div');
    fjnMeta.className = 'fjn_news__meta';

    var fjnSource = document.createElement('span');
    fjnSource.className = 'fjn_news__source';
    fjnSource.textContent = '来源：' + fjnItem.source;

    var fjnId = document.createElement('span');
    fjnId.className = 'fjn_news__id';
    fjnId.textContent = '#' + fjnItem.id;

    fjnHead.appendChild(fjnTitle);
    fjnHead.appendChild(fjnTime);
    fjnMeta.appendChild(fjnSource);
    fjnMeta.appendChild(fjnId);
    fjnLi.appendChild(fjnHead);
    fjnLi.appendChild(fjnSummary);
    fjnLi.appendChild(fjnMeta);

    return fjnLi;
  }

  function fjnShowState(fjnType, fjnText) {
    fjnNewsState.className = 'fjn_news__state' + (fjnType ? ' fjn_news__state--' + fjnType : '');
    fjnNewsState.textContent = fjnText;
  }

  fetch(fjnApiUrl)
    .then(function (fjnResponse) {
      return fjnResponse.json();
    })
    .then(function (fjnResult) {
      console.log('[fjn_news] 接口返回数据：', fjnResult);

      if (fjnResult.code !== 0 || !fjnResult.data) {
        fjnNewsCount.textContent = '加载失败';
        fjnShowState('error', fjnResult.msg || '获取新闻数据失败');
        return;
      }

      var fjnListData = fjnResult.data.list || [];
      fjnNewsCount.textContent = '共 ' + fjnResult.data.total + ' 条';
      fjnNewsList.innerHTML = '';

      for (var fjnI = 0; fjnI < fjnListData.length; fjnI++) {
        var fjnNode = fjnCreateNewsItem(fjnListData[fjnI]);
        fjnNode.style.animationDelay = (fjnI * 0.05).toFixed(2) + 's';
        fjnNewsList.appendChild(fjnNode);
      }

      if (fjnListData.length === 0) {
        fjnNewsCount.textContent = '共 0 条';
        fjnShowState('', '暂无新闻数据');
      } else {
        fjnShowState('hidden', '');
      }
    })
    .catch(function (fjnError) {
      console.error('[fjn_news] 请求异常：', fjnError);
      fjnNewsCount.textContent = '加载失败';
      fjnShowState('error', '网络请求失败，请确认后台服务已启动（端口 8623）');
    });
})();
