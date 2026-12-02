/**
 * 姓名：付佳宁 | 学号：24002120623 |
 * 时间：2026-11-20 | 大模型：DeepSeek-V4.1-Flash
 * 说明：图文列表页交互，fetch 调用 GET /api/gallery 并渲染网格卡片
 */
(function () {
  'use strict';

  var fjnGalleryApi = document.getElementById('fjnGalleryApi');
  var fjnGalleryCount = document.getElementById('fjnGalleryCount');
  var fjnGalleryList = document.getElementById('fjnGalleryList');
  var fjnGalleryState = document.getElementById('fjnGalleryState');

  if (!fjnGalleryList) {
    console.error('[fjn_gallery] 未找到图文列表容器 fjnGalleryList');
    return;
  }

  var fjnApiUrl = window.location.origin + '/api/gallery';
  if (fjnGalleryApi) {
    fjnGalleryApi.textContent = 'GET ' + fjnApiUrl;
  }

  // 占位色块配色，图片加载失败时按序使用
  var fjnPalette = [
    'linear-gradient(140deg, #1e3a8a, #0ea5e9)',
    'linear-gradient(140deg, #4c1d95, #db2777)',
    'linear-gradient(140deg, #064e3b, #10b981)',
    'linear-gradient(140deg, #7c2d12, #f97316)',
    'linear-gradient(140deg, #0c4a6e, #22d3ee)',
    'linear-gradient(140deg, #3f1d38, #a855f7)'
  ];

  /**
   * 渲染单张图文卡片
   * @param {object} fjnItem 图文数据
   * @param {number} fjnIndex 序号，用于挑选占位色
   * @returns {HTMLElement} 列表项
   */
  function fjnCreateGalleryItem(fjnItem, fjnIndex) {
    var fjnLi = document.createElement('li');
    fjnLi.className = 'fjn_gallery__item';

    var fjnCard = document.createElement('figure');
    fjnCard.className = 'fjn_gallery__card';

    var fjnMedia = document.createElement('div');
    fjnMedia.className = 'fjn_gallery__media';
    fjnMedia.style.background = fjnPalette[fjnIndex % fjnPalette.length];

    var fjnImg = document.createElement('img');
    fjnImg.className = 'fjn_gallery__img';
    fjnImg.src = fjnItem.img_url;
    fjnImg.alt = fjnItem.title;
    fjnImg.loading = 'lazy';

    var fjnBroken = document.createElement('div');
    fjnBroken.className = 'fjn_gallery__broken';
    var fjnBrokenTitle = document.createElement('strong');
    fjnBrokenTitle.textContent = fjnItem.category;
    var fjnBrokenTip = document.createElement('span');
    fjnBrokenTip.textContent = '图片加载失败';
    fjnBroken.appendChild(fjnBrokenTitle);
    fjnBroken.appendChild(fjnBrokenTip);

    fjnImg.addEventListener('error', function () {
      console.error('[fjn_gallery] 图片加载失败：', fjnItem.img_url);
      fjnImg.remove();
      fjnMedia.classList.add('fjn_gallery__media--broken');
    });

    var fjnBody = document.createElement('figcaption');
    fjnBody.className = 'fjn_gallery__body';

    var fjnCategory = document.createElement('span');
    fjnCategory.className = 'fjn_gallery__category';
    fjnCategory.textContent = fjnItem.category;

    var fjnTitle = document.createElement('h3');
    fjnTitle.className = 'fjn_gallery__title';
    fjnTitle.textContent = fjnItem.title;

    var fjnDesc = document.createElement('p');
    fjnDesc.className = 'fjn_gallery__desc';
    fjnDesc.textContent = fjnItem.description;

    fjnMedia.appendChild(fjnImg);
    fjnMedia.appendChild(fjnBroken);
    fjnBody.appendChild(fjnCategory);
    fjnBody.appendChild(fjnTitle);
    fjnBody.appendChild(fjnDesc);
    fjnCard.appendChild(fjnMedia);
    fjnCard.appendChild(fjnBody);
    fjnLi.appendChild(fjnCard);

    return fjnLi;
  }

  function fjnShowState(fjnType, fjnText) {
    fjnGalleryState.className = 'fjn_gallery__state' + (fjnType ? ' fjn_gallery__state--' + fjnType : '');
    fjnGalleryState.textContent = fjnText;
  }

  fetch(fjnApiUrl)
    .then(function (fjnResponse) {
      return fjnResponse.json();
    })
    .then(function (fjnResult) {
      console.log('[fjn_gallery] 接口返回数据：', fjnResult);

      if (fjnResult.code !== 0 || !fjnResult.data) {
        fjnGalleryCount.textContent = '加载失败';
        fjnShowState('error', fjnResult.msg || '获取图文数据失败');
        return;
      }

      var fjnListData = fjnResult.data.list || [];
      fjnGalleryCount.textContent = '共 ' + fjnResult.data.total + ' 条';
      fjnGalleryList.innerHTML = '';

      for (var fjnI = 0; fjnI < fjnListData.length; fjnI++) {
        var fjnNode = fjnCreateGalleryItem(fjnListData[fjnI], fjnI);
        fjnNode.style.animationDelay = (fjnI * 0.06).toFixed(2) + 's';
        fjnGalleryList.appendChild(fjnNode);
      }

      if (fjnListData.length === 0) {
        fjnGalleryCount.textContent = '共 0 条';
        fjnShowState('', '暂无图文数据');
      } else {
        fjnShowState('hidden', '');
      }
    })
    .catch(function (fjnError) {
      console.error('[fjn_gallery] 请求异常：', fjnError);
      fjnGalleryCount.textContent = '加载失败';
      fjnShowState('error', '网络请求失败，请确认后台服务已启动（端口 8623）');
    });
})();
