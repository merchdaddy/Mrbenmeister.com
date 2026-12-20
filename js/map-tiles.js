/* Keyless dark basemap for Leaflet 1.9.4.
   Esri World Dark Gray Canvas — no API key, no watermarks. */
(function (global) {
  const BASE_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}';
  const LABEL_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}';
  const ATTRIBUTION = 'Tiles © Esri — Esri, DeLorme, NAVTEQ';

  function addDarkBasemap(map, options) {
    const opts = options || {};
    const showAttribution = opts.attribution !== false;
    const tileOpts = {
      maxZoom: 19,
      maxNativeZoom: 16
    };

    const base = L.tileLayer(BASE_URL, {
      ...tileOpts,
      attribution: showAttribution ? ATTRIBUTION : ''
    }).addTo(map);

    L.tileLayer(LABEL_URL, {
      ...tileOpts,
      attribution: '',
      pane: 'overlayPane'
    }).addTo(map);

    return base;
  }

  global.addDarkBasemap = addDarkBasemap;
}(window));
