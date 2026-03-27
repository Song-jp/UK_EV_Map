// === 1. 初始化设置 ===
let currentYear = '2025';
let currentLevel = 'lad'; // 默认 LAD 级别
let selectedAreas = new Set();
let geojsonLayer;
let map;

// 存放所有外部读取的数据
let datasets = {
    lad: { geo: null, data: {} },
    region: { geo: null, data: {} }
};

// === 2. 初始化地图容器 ===
map = L.map('map').setView([53.5, -2.5], 6);

// === 3. 数据加载 ===
Promise.all([
    fetch('lad2024.geojson').then(res => res.json()),
    fetch('ev_data_lad.json').then(res => res.json()),
    fetch('uk_regions_merged.geojson').then(res => res.json()),
    fetch('ev_data_region.json').then(res => res.json())
]).then(([ladGeo, ladData, regionGeo, regionData]) => {
    console.log(" Data loaded successfully!");
    datasets.lad.geo = ladGeo;
    datasets.lad.data = ladData;
    datasets.region.geo = regionGeo;
    datasets.region.data = regionData;

    renderMap();
}).catch(error => {
    console.error(" Error loading data:", error);
    alert("Data loading failed. Please check your JSON/GeoJSON files.");
});

// 核心匹配函数：解决带括号后缀等命名不一致问题
function getMatchedEvAreaName(mapAreaName, evDataObj) {
    const yearData = evDataObj[currentYear] || {};
    if (yearData[mapAreaName] !== undefined) return mapAreaName;
    for (let evKey in yearData) {
        if (evKey.startsWith(mapAreaName)) return evKey;
    }
    return mapAreaName;
}

// === 4. 颜色与渲染逻辑 (渗透率专用 - 极致对数分级) ===

// LAD 级别：在 2.5% ~ 8.0% 之间密集切分
const gradesLAD = [0, 0.05, 0.3, 1.0, 2.5, 4.0, 5.5, 8.0, 15.0];
// Region 级别：最高阈值收紧到 10%
const gradesRegion = [0, 0.05, 0.3, 1.0, 2.5, 4.5, 6.0, 8.0, 10.0];

function getColor(d, level) {
    const grades = level === 'lad' ? gradesLAD : gradesRegion;
    return d > grades[8] ? '#800026' :
           d > grades[7] ? '#BD0026' :
           d > grades[6] ? '#E31A1C' :
           d > grades[5] ? '#FC4E2A' :
           d > grades[4] ? '#FD8D3C' :
           d > grades[3] ? '#FEB24C' :
           d > grades[2] ? '#FED976' :
           d > grades[1] ? '#FFEDA0' :
                           '#ECECEC';
}

function style(feature) {
    const mapAreaName = currentLevel === 'lad' ? feature.properties.LAD24NM : feature.properties.RegionName;
    const currentEvData = datasets[currentLevel].data;
    const actualEvAreaName = getMatchedEvAreaName(mapAreaName, currentEvData);

    const yearData = currentEvData[currentYear] || {};
    const evPenetration = yearData[actualEvAreaName] || 0.0;
    const isSelected = selectedAreas.has(actualEvAreaName);

    return {
        fillColor: getColor(evPenetration, currentLevel),
        weight: isSelected ? 3 : 1,
        opacity: 1,
        color: isSelected ? '#0078D4' : 'white',
        fillOpacity: 0.85
    };
}

function onEachFeature(feature, layer) {
    layer.on({
        click: function(e) {
            const mapAreaName = currentLevel === 'lad' ? feature.properties.LAD24NM : feature.properties.RegionName;
            const currentEvData = datasets[currentLevel].data;
            const actualEvAreaName = getMatchedEvAreaName(mapAreaName, currentEvData);

            if (selectedAreas.has(actualEvAreaName)) {
                selectedAreas.delete(actualEvAreaName);
            } else {
                selectedAreas.add(actualEvAreaName);
            }
            geojsonLayer.setStyle(style);
            updateInfoPanel();
        }
    });
}

function renderMap() {
    if (geojsonLayer) {
        map.removeLayer(geojsonLayer);
    }
    const currentGeoData = datasets[currentLevel].geo;
    if (!currentGeoData) return;

    geojsonLayer = L.geoJSON(currentGeoData, {
        style: style,
        onEachFeature: onEachFeature
    }).addTo(map);

    updateLegendHTML();
}

// 更新侧边栏：显示为英文
function updateInfoPanel() {
    const list = document.getElementById('selectedList');
    list.innerHTML = '';

    if (selectedAreas.size === 0) {
        list.innerHTML = '<li class="empty-tip">Click on the map to view data...</li>';
        return;
    }

    const currentEvData = datasets[currentLevel].data;
    const yearData = currentEvData[currentYear] || {};
    const sortedAreas = Array.from(selectedAreas).sort();

    sortedAreas.forEach(area => {
        const pen = yearData[area] || 0.0;
        const li = document.createElement('li');
        // Penetration 保留两位小数，加上 %
        li.innerHTML = `<strong>${area}</strong><br/>Penetration: <span style="color:#D83B01; font-weight:bold;">${pen.toFixed(2)}%</span>`;
        list.appendChild(li);
    });
}

// === 5. UI 控件与图例 ===

const yearSelect = document.getElementById('yearSelect');
for (let y = 2011; y <= 2025; y++) {
    let option = document.createElement('option');
    option.value = y;
    option.text = y; // 英国习惯直接显示年份数字
    if (y === 2025) option.selected = true;
    yearSelect.appendChild(option);
}

yearSelect.addEventListener('change', (e) => {
    currentYear = e.target.value;
    if (geojsonLayer) geojsonLayer.setStyle(style);
    updateInfoPanel();
});

document.getElementById('levelSelect').addEventListener('change', (e) => {
    currentLevel = e.target.value;
    selectedAreas.clear();
    updateInfoPanel();
    renderMap();
});

document.getElementById('selectAllBtn').addEventListener('click', () => {
    const currentGeoData = datasets[currentLevel].geo;
    if (!currentGeoData) return;

    const currentEvData = datasets[currentLevel].data;

    currentGeoData.features.forEach(f => {
        const mapAreaName = currentLevel === 'lad' ? f.properties.LAD24NM : f.properties.RegionName;
        const actualEvAreaName = getMatchedEvAreaName(mapAreaName, currentEvData);
        selectedAreas.add(actualEvAreaName);
    });

    geojsonLayer.setStyle(style);
    updateInfoPanel();
});

document.getElementById('clearBtn').addEventListener('click', () => {
    selectedAreas.clear();
    geojsonLayer.setStyle(style);
    updateInfoPanel();
});

// === 6. 动态图例逻辑：英文显示 ===
const legend = L.control({ position: 'bottomright' });
let legendDiv;

legend.onAdd = function (map) {
    legendDiv = L.DomUtil.create('div', 'info legend');
    updateLegendHTML();
    return legendDiv;
};
legend.addTo(map);

function updateLegendHTML() {
    if (!legendDiv) return;

    const grades = currentLevel === 'lad' ? gradesLAD : gradesRegion;
    const levelName = currentLevel === 'lad' ? 'LAD' : 'Region';

    // 图例标题：EV Penetration
    legendDiv.innerHTML = `<h4> EV Penetration (${levelName})</h4>`;

    for (let i = 0; i < grades.length; i++) {
        let labelText;
        if (grades[i] === 0) {
            labelText = 'No Data';
        } else if (grades[i + 1]) {
            labelText = grades[i] + '% &ndash; ' + grades[i + 1] + '%';
        } else {
            labelText = grades[i] + '%+';
        }

        // 加上极小值确保取到对应档位的颜色
        legendDiv.innerHTML +=
            '<i style="background:' + getColor(grades[i] + 0.001, currentLevel) + '"></i> ' + labelText + '<br>';
    }
}