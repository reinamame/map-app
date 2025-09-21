// Import Leaflet library
const L = window.L


// ===== 1. 地図の初期化とベースマップ設定 ===== 
const baseMap = 
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { 
  attribution: "© OpenStreetMap contributors", 
}) 
// 地図を初期化(大阪市で表示) 
const map = L.map("map", { 
  center: [34.6937, 135.5023], // 大阪市 
  zoom: 13, 
  minZoom: 9, 
  maxZoom: 18,  
  layers: [baseMap] 
})

// GeoJSON 読み込み
fetch("data/N03-19_27_190101.geojson")
  .then(res => res.json())
  .then(data => {
    // 大阪府（強調表示）
    const osakaLayer = L.geoJSON(data, {
      filter: f => f.properties.N03_007 && f.properties.N03_007.startsWith("27"),
      style: {
        color: "#525252ff",
        weight: 2,
        fillColor: "#f9f9f2ff", 
        fillOpacity: 0.2
      },
    }).addTo(map)
  })

// ===== 2. 災害関連レイヤー定義 =====

// 土地条件図レイヤー
const landLayer = L.tileLayer("https://cyberjapandata.gsi.go.jp/xyz/lcm25k_2012/{z}/{x}/{y}.png", {
  opacity: 0.5,
  attribution: "© 国土地理院",
  maxZoom: 18,
  minZoom: 10,
})

// 自然地形分類レイヤー
const landformLayer = L.vectorGrid.protobuf(
  "https://cyberjapandata.gsi.go.jp/xyz/experimental_landformclassification1/{z}/{x}/{y}.pbf",
  {
    vectorTileLayerStyles: {
      landformclassification1: {
        weight: 1,
        color: "#ff0000",
        opacity: 0.6,
        fillColor: "#ff0000",
        fillOpacity: 0.3,
      },
    },
    attribution: "© 国土地理院",
    maxZoom: 18,
    minZoom: 10,
    interactive: true,
  },
)

// 土石流警戒区域レイヤー
const landslideLayer = L.tileLayer("https://disaportaldata.gsi.go.jp/raster/05_dosekiryukeikaikuiki/{z}/{x}/{y}.png", {
  opacity: 0.7,
  attribution: "© 国土地理院",
  maxZoom: 18,
  minZoom: 10,
})

// 洪水浸水想定区域レイヤー
const floodLayer = L.tileLayer("https://disaportaldata.gsi.go.jp/raster/01_flood_l2_shinsuishin_data/{z}/{x}/{y}.png", {
  opacity: 0.7,
  attribution: "© 国土地理院",
  maxZoom: 18,
  minZoom: 10,
})

// 津波浸水想定区域レイヤー
const tsunamiLayer = L.tileLayer("https://disaportaldata.gsi.go.jp/raster/04_tsunami_newlegend_data/{z}/{x}/{y}.png", {
  opacity: 0.7,
  attribution: "© 国土地理院",
  maxZoom: 18,
  minZoom: 10,
})

// 人工地形分類レイヤー
const artificialLandformLayer = L.vectorGrid.protobuf(
  "https://cyberjapandata.gsi.go.jp/xyz/experimental_landformclassification2/{z}/{x}/{y}.pbf",
  {
    vectorTileLayerStyles: {
      landformclassification2: {
        weight: 1,
        color: "#0066cc",
        opacity: 0.6,
        fillColor: "#0066cc",
        fillOpacity: 0.3,
      },
    },
    attribution: "© 国土地理院",
    maxZoom: 18,
    minZoom: 10,
    interactive: true,
  },
)

// ===== 3. レイヤーコントロールの追加 =====
const baseLayers = {
  地図: baseMap,
}

const overlays = {
  土地条件図: landLayer,
  津波浸水想定区域: tsunamiLayer,
  洪水浸水想定区域: floodLayer,
  土石流警戒区域: landslideLayer,
}

L.control.layers(baseLayers, overlays).addTo(map)
landLayer.addTo(map) // 初期表示レイヤー

// ===== 4. 現在地取得とマーカー表示 =====
let currentLocationMarker = null
let currentLocation = null


map.on("locationfound", (e) => {
  const lat = e.latlng.lat
  const lng = e.latlng.lng

  // 大阪府の範囲判定（緯度:34.2〜34.9, 経度:135.0〜135.7）
  const inOsaka = lat >= 34.2 && lat <= 34.9 && lng >= 135.0 && lng <= 135.7

  if (inOsaka) {
  currentLocation = e.latlng
  if (!currentLocationMarker) {
    currentLocationMarker = L.marker(e.latlng).addTo(map).bindPopup("現在地")
  } else {
    currentLocationMarker.setLatLng(e.latlng)
  }
  currentLocationMarker.openPopup()

  // 大阪府内の場合のみ地図を移動
  alert("現在地は大阪府内です。地図は移動しません。")
  } else {
    alert("現在地は大阪府の範囲外です。地図は移動しません。")
  }
})



// 現在地に戻るボタンを作成
const locateControl = L.control({ position: "topright" })

locateControl.onAdd = () => {
  const btn = L.DomUtil.create("button", "locate-button")
  btn.type = "button"
  btn.title = "現在地に戻る"
  btn.textContent = "📍現在地"

  // 地図操作と競合しないように設定
  L.DomEvent.disableClickPropagation(btn)
  L.DomEvent.disableScrollPropagation(btn)

  btn.onclick = () => {
    map.locate({ setView: false, maxZoom: 16 })
  }

  return btn
}

locateControl.addTo(map)

// ===== 5. 凡例のUI構築（HTML + スタイル） =====
const legendDiv = L.DomUtil.create("div", "legend-toggle")
legendDiv.innerHTML = `
    <div id="legendContent" style="
        display: none;
        position: absolute;
        bottom: 100px;
        right: 10px;
        background: white;
        padding: 10px;
        border: 1px solid #999;
        width: 300px;
        max-height: 320px;
        overflow-y: auto;
        box-shadow: 0 0 10px rgba(0,0,0,0.3);
        z-index: 1000;
    ">
        <!-- 凡例切り替えボタン -->
        <div style="display: flex; justify-content: center; gap: 8px; margin-bottom: 10px; flex-wrap: wrap;">
            <button id="showLandLegend" class="legend-button">土地条件図</button>
            <button id="showTsunamiLegend" class="legend-button">津波・洪水</button>
            <button id="showLandslideLegend" class="legend-button">土石流警戒</button>
        </div>

        <!-- 凡例画像表示コンテナ -->
        <div id="resizableContainer" style="display: none;">
            <img id="landLegendImg" style="width: 280px;" src="land-legend.png" alt="土地条件図凡例">
            <img id="tsunamiLegendImg" style="width: 280px; display: none;" src="https://disaportal.gsi.go.jp/hazardmapportal/hazardmap/copyright/img/shinsui_legend3.png" alt="津波・洪水浸水想定図凡例">
            <img id="landslideLegendImg" style="width: 280px; display: none;" src="https://disaportal.gsi.go.jp/hazardmapportal/hazardmap/copyright/img/keikai_dosekiryu.png" alt="土石流警戒図凡例">
        </div>
    </div>

    <!-- 凡例表示切替ボタン -->
    <button id="toggleLegend" style="
        position: absolute;
        bottom: 10px;
        right: 10px;
        z-index: 1001;
        background: #007cba;
        color: white;
        border: none;
        padding: 8px 12px;
        cursor: pointer;
        border-radius: 4px;
        font-size: 12px;
    ">凡例</button>
`

// 凡例を地図右下に追加
const customLegend = L.control({ position: "bottomright" })
customLegend.onAdd = () => legendDiv
customLegend.addTo(map)

// ===== 6. 凡例パネル開閉・切替処理 =====

// 凡例の表示/非表示を切り替える
document.getElementById("toggleLegend").addEventListener("click", () => {
  const content = document.getElementById("legendContent")
  const btn = document.getElementById("toggleLegend")
  const isVisible = content.style.display === "block"

  content.style.display = isVisible ? "none" : "block"
  btn.textContent = isVisible ? "凡例" : "凡例を隠す"
})

// 特定の凡例画像だけを表示
function showLegend(targetId) {
  const elements = ["landLegendImg", "tsunamiLegendImg", "landslideLegendImg"]
  const container = document.getElementById("resizableContainer")
  const buttons = document.querySelectorAll(".legend-button")

  container.style.display = "block"

  // すべての凡例を非表示にして、指定されたもののみ表示
  elements.forEach((id) => {
    document.getElementById(id).style.display = id === targetId ? "block" : "none"
  })

  // ボタンのアクティブ状態を更新
  buttons.forEach((btn) => btn.classList.remove("active"))
  document
    .getElementById(
      "show" +
        targetId
          .replace("Img", "")
          .replace("land", "Land")
          .replace("tsunami", "Tsunami")
          .replace("landslide", "Landslide") +
        "Legend",
    )
    .classList.add("active")
}

// 各ボタンに画像切替処理をバインド
document.getElementById("showLandLegend").addEventListener("click", () => showLegend("landLegendImg"))
document.getElementById("showTsunamiLegend").addEventListener("click", () => showLegend("tsunamiLegendImg"))
document.getElementById("showLandslideLegend").addEventListener("click", () => showLegend("landslideLegendImg"))

// ===== 7. 地形判別機能 =====
let lastCurrentLocationHTML = "";  // 現在地情報を保存するための変数
let isTerrainDetectionMode = false // 地形判別モードのフラグ
let terrainMarker = null // 地図上のマーカー

async function getTerrainFromAPI(lat, lng) {
  try {
    console.log(`地形判別開始: 座標 ${lat}, ${lng}`)

    // ズームレベル14で地形分類データを取得　タイル座標の計算
    const zoom = 14
    const tileX = Math.floor(((lng + 180) / 360) * Math.pow(2, zoom))
    const tileY = Math.floor(
      ((1 - Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) / 2) *
        Math.pow(2, zoom),
    )

    console.log(`タイル座標: ${zoom}/${tileX}/${tileY}`)

    // データ取得対象URL
    const urls = [
      {
        url: `https://cyberjapandata.gsi.go.jp/xyz/experimental_landformclassification1/${zoom}/${tileX}/${tileY}.geojson`,
        type: "natural",
      },
      {
        url: `https://cyberjapandata.gsi.go.jp/xyz/experimental_landformclassification2/${zoom}/${tileX}/${tileY}.geojson`,
        type: "artificial",
      },
    ]

    let bestMatch = null
    let minDistance = Number.POSITIVE_INFINITY

    for (const { url, type } of urls) {
      try {
        console.log(`データ取得中: ${url}`)
        const response = await fetch(url)

        if (!response.ok) {
          console.log(`データなし: ${url} (${response.status})`)
          continue
        }

        const data = await response.json()
        console.log(`取得したデータ (${type}):`, data)

        if (data.features && data.features.length > 0) {
          data.features.forEach((feature) => {
            console.log(`フィーチャー (${type}):`, feature)
            console.log("プロパティ:", feature.properties)

            if (feature.geometry && feature.geometry.coordinates) {
              // ポイント内判定またはポリゴン内判定
              let isInside = false
              let featureLat, featureLng

              if (feature.geometry.type === "Point") {
                ;[featureLng, featureLat] = feature.geometry.coordinates
                const distance = Math.sqrt(Math.pow(lat - featureLat, 2) + Math.pow(lng - featureLng, 2))
                if (distance < 0.001) {
                  // 約100m以内
                  isInside = true
                }
              } else if (feature.geometry.type === "Polygon") {
                // ポリゴン内判定（レイキャスティング法）
                isInside = isPointInPolygon([lng, lat], feature.geometry.coordinates[0])

                // 距離計算用の重心も計算
                const coords = feature.geometry.coordinates[0]
                featureLng = coords.reduce((sum, coord) => sum + coord[0], 0) / coords.length
                featureLat = coords.reduce((sum, coord) => sum + coord[1], 0) / coords.length
              } else if (feature.geometry.type === "MultiPolygon") {
                // MultiPolygonの場合、各ポリゴンをチェック
                for (const polygon of feature.geometry.coordinates) {
                  if (isPointInPolygon([lng, lat], polygon[0])) {
                    isInside = true
                    break
                  }
                }

                // 重心計算（最初のポリゴンを使用）
                if (feature.geometry.coordinates[0] && feature.geometry.coordinates[0][0]) {
                  const coords = feature.geometry.coordinates[0][0]
                  featureLng = coords.reduce((sum, coord) => sum + coord[0], 0) / coords.length
                  featureLat = coords.reduce((sum, coord) => sum + coord[1], 0) / coords.length
                }
              }

              if (isInside || (featureLat && featureLng)) {
                const distance =
                  featureLat && featureLng
                    ? Math.sqrt(Math.pow(lat - featureLat, 2) + Math.pow(lng - featureLng, 2))
                    : 0

                if (isInside || distance < minDistance) {
                  minDistance = distance
                  bestMatch = { feature, type }
                  console.log(`マッチした地形 (${type}):`, feature.properties)
                }
              }
            }
          })
        }
      } catch (error) {
        console.log(`URL ${url} でエラー:`, error)
      }
    }

    if (bestMatch && bestMatch.feature.properties) {
      const props = bestMatch.feature.properties
      console.log("全プロパティ:", props)

      // GSIの地形分類データで使用される可能性のあるプロパティ名
      const code =
        props.LandformClassification ||
        props.landform_classification ||
        props.code ||
        props.type ||
        props.class ||
        props.classification ||
        props.landform ||
        props.地形分類 ||
        props.分類コード ||
        props.CODE ||
        props.TYPE ||
        props.CLASS

      console.log("取得したコード:", code)
      console.log("データタイプ:", bestMatch.type)

      // 地形名への変換
      if (code) {
        const terrainName = getLandformName(code)
        console.log("変換後の地形名:", terrainName)
        return terrainName
      } else {
        // プロパティが見つからない場合、全プロパティを表示
        console.log("地形分類コードが見つかりません。利用可能なプロパティ:", Object.keys(props))
        return `地形データあり（${bestMatch.type === "natural" ? "自然地形" : "人工地形"}）- プロパティ: ${Object.keys(props).join(", ")}`
      }
    } else {
      console.log("該当する地形分類が見つかりませんでした")
      return "地形分類データなし"
    }
  } catch (error) {
    console.error("API呼び出しエラー:", error)
    return "データ取得エラー"
  }
}

// ポリゴン内判定関数
function isPointInPolygon(point, polygon) { // pointは判定したい点の座標
  // 初期化
  const x = point[0],
    y = point[1]
  let inside = false

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][0],
      yi = polygon[i][1]
    const xj = polygon[j][0],
      yj = polygon[j][1]

    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside
    }
  }

  return inside
}

function getLandformName(code) {
  const landformTypes = {
    // === ベクトルタイル「地形分類」 ===

    // 山地・丘陵地
    10101: "山地斜面",
    11201: "火砕丘",
    11202: "溶岩円頂丘",
    11203: "火口",
    11204: "溶岩流地形",
    1010101: "山地",

    // 崖・段丘崖
    10202: "崖/壁岩",
    10204: "禿しゃ地・露岩",
    2010201: "崖（段丘崖）",

    // 地すべり地形
    10205: "地すべり（滑落崖）／地すべり（崩壊部）",
    10206: "地すべり（移動体）／地すべり（堆積部）",

    // 台地・段丘
    10301: "高位面",
    10302: "上位面",
    10303: "中位面",
    10304: "下位面",
    10305: "完新世段丘／低位面",
    10306: "台地･段丘",
    10307: "対比困難な段丘",
    10308: "洪積台地",
    10310: "岩石台地",
    10312: "溶岩台地",
    10314: "更新世段丘",
    10508: "台地･段丘状の地形",
    2010101: "段丘面",

    // 山麓堆積地形
    10401: "麓屑面",
    10402: "崖錐",
    10403: "土石流堆",
    10404: "土石流段丘",
    10406: "山麓堆積地形",
    10407: "崖錐・麓屑面・土石流堆",
    3010101: "山麓堆積地形",

    // 扇状地
    10501: "扇状地",
    10502: "緩扇状地",
    3020101: "扇状地",

    // 自然堤防
    10503: "自然堤防",
    3040101: "微高地（自然堤防）",

    // 天井川等
    10506: "天井川・天井川沿いの微高地／天井川沿微高地",
    10507: "旧天井川の微高地",
    10801: "天井川の部分",

    // 砂州・砂丘
    10504: "砂丘",
    10505: "砂（礫）堆・州",
    10512: "砂州・砂堆・砂丘",
    3050101: "砂州・砂丘",

    // 凹地・浅い谷
    10601: "凹地・浅い谷",
    2010301: "浅い谷",

    // 氾濫平野・海岸平野
    10701: "谷底平野・氾濫平野",
    10702: "海岸平野・三角州",
    10705: "湖岸平野・三角州",
    3030101: "氾濫平野",

    // 後背低地・湿地
    10703: "後背低地",
    10804: "湿地／湿地・水草地",
    3030201: "後背湿地",

    // 旧河道
    10704: "旧河道",
    3040201: "旧河道（明瞭）",
    3040202: "旧河道（不明瞭）",
    3040301: "落堀",

    // 河川敷・浜
    10802: "高水敷",
    10803: "低水敷・浜",
    10807: "低水敷・浜・潮汐平野",
    10808: "高水敷・低水敷・浜",

    // 水部
    10805: "落堀",
    10806: "潮汐平野",
    10901: "水部",
    10903: "河川・水涯線及び水面",
    5010201: "現河道・水面",

    // 旧水部
    10904: "旧水部",
    5010301: "旧水部",

    // 	切土地
    11001: "切土地／平坦化地",
    11003: "切土斜面",
    11009: "凹陥地",
    11011: "切土地",
    4010301: "切土地",

    11002: "農耕平坦化地",

    11008: "干拓地",
    4010101: "干拓地",

    11004: "盛土斜面",
    11005: "高い盛土地",
    11006: "盛土地",
    11007: "埋土地",
    11014: "盛土地・埋立地",
    4010201: "盛土地・埋立地",

    11010: "改変工事中",
  }

  // コードを文字列に変換して、前後の空白を削除
  const codeStr = String(code).trim()
  // デバッグ用にどのコードが渡されたか表示
  console.log(`地形分類コード変換: ${codeStr}`)

  // 完全一致を最優先
  if (landformTypes[codeStr]) {
    console.log(`完全一致: ${landformTypes[codeStr]}`)
    return landformTypes[codeStr]
  }

  // 特殊なケース：数値以外の文字列が含まれる場合
  if (isNaN(Number.parseInt(codeStr))) {
    return `地形分類（${codeStr}）`
  }

  // どの分類にも該当しない場合
  console.log(`未知の地形分類コード: ${codeStr}`)
  return `未分類地形（コード: ${codeStr}）`
}

//===現在地の情報を取得して画面上に表示する関数===//
async function updateCurrentLocationInfo(lat, lng) {
  const infoCard = document.getElementById("infoCard") // 現在地や地形判別の結果を表示するための領域　html内のid=infocardの要素取得
  const currentLocationInfo = document.getElementById("currentLocationInfo") //現在地に関する詳細情報
  const defaultMessage = document.getElementById("defaultMessage") // 現在地未取得時に表示するメッセージ

  // 表示を切り替え
  defaultMessage.style.display = "none"
  currentLocationInfo.style.display = "block"

  try {
    // 地形分類を取得
    const terrainType = await getTerrainFromAPI(lat, lng)
    document.getElementById("currentTerrain").textContent = terrainType

    // 災害リスクを評価
    const detailedRiskData = getDetailedRiskByTerrain(terrainType)

    if (detailedRiskData) {
      document.getElementById("disasterRisk").innerHTML = detailedRiskData.risk
      // document.getElementById("groundFeature").textContent = detailedRiskData.groundFeature
      document.getElementById("warnings").innerHTML = detailedRiskData.warnings
    } else {
      // フォールバック: 従来の汎用的なリスク評価
      const riskAssessment = await assessDisasterRisk(lat, lng, terrainType)
      document.getElementById("disasterRisk").innerHTML = riskAssessment.risk
      document.getElementById("warnings").innerHTML = riskAssessment.warnings
    }

    // 最寄り避難所を検索（模擬データ）
    const nearestShelter = "模擬データ: 最寄り避難所はありません"
    document.getElementById("nearestShelter").innerHTML = nearestShelter

    // 過去の災害履歴を取得（模擬データ）
    const disasterHistory = "模擬データ: 過去の災害履歴はありません"
    document.getElementById("disasterHistory").innerHTML = disasterHistory
  // try内でエラーが起きた場合の処理
  } catch (error) {
    console.error("現在地情報の取得に失敗:", error)
    document.getElementById("currentTerrain").textContent = "データ取得エラー"
  }
  lastCurrentLocationHTML = infoCard.innerHTML;
}

// CSVの内容を格納する空オブジェクト
let riskDatabase = {}

// CSVデータを読み込んでリスクデータベースを構築
async function loadRiskDatabase() {
  try {
    const response = await fetch(
      "./data/geodata.csv",
    )

    const csvText = await response.text() // CSV 内容を文字列として取得。

    // CSVをパース
    const lines = csvText.split("\n")
    const headers = lines[0].split(",").map((h) => h.trim().replace(/"/g, "")) // 1行目をヘッダーとして扱う
    // CSVの各行を処理
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim()
      if (!line) continue
      // 行の値をヘッダーに対応させる
      const values = line.split(",").map((v) => v.trim().replace(/"/g, ""))
      const row = {}

      headers.forEach((header, index) => {
        row[header] = values[index] || ""
      })

      if (row.name && row.name !== "") {
        // リスクレベルに応じた色分け
        let riskColor = "#27ae60" // 低リスク（緑）
        if (row.evaluation === "高") {
          riskColor = "#e74c3c" // 高リスク（赤）
        } else if (row.evaluation === "中") {
          riskColor = "#f39c12" // 中リスク（オレンジ）
        }

        riskDatabase[row.name] = {
          risk: `<span style="color: ${riskColor};">${row.risk || "災害リスク"}: ${row.evaluation || "不明"}</span>`,
          warnings: row.description || "基本的な防災対策を継続してください"
        }

      }
    }

    console.log("災害リスクデータベースを読み込みました:", Object.keys(riskDatabase).length, "件")
  } catch (error) {
    console.error("CSVデータの読み込みに失敗:", error)
    // フォールバック: 既存のハードコードデータを使用
    initializeFallbackRiskDatabase()
  }
}

function getDetailedRiskByTerrain(terrainType) {
  // 地形名での完全一致を確認
  if (riskDatabase[terrainType]) {
    return riskDatabase[terrainType]
  }

  // 部分一致での検索
  for (const [key, value] of Object.entries(riskDatabase)) {
    if (terrainType.includes(key) || key.includes(terrainType)) {
      return value
    }
  }

  // マッチしない場合はnullを返す（フォールバック処理へ）
  return null
}

// 任意地点クリック時
map.on("click", async (e) => {
  if (!isTerrainDetectionMode) return;

  const lat = e.latlng.lat;
  const lng = e.latlng.lng;

  // 既存マーカーを削除
  if (terrainMarker) map.removeLayer(terrainMarker);

  // マーカー追加（任意）
  terrainMarker = L.marker([lat, lng]).addTo(map);

  try {
    // 地形取得
    const terrainType = await getTerrainFromAPI(lat, lng);

    // 簡易リスク取得
    const simpleRisk = getDetailedRiskByTerrain(terrainType);

    // カードに表示
    const infoCard = document.getElementById("infoCard");
    infoCard.innerHTML = `
      <div style="padding:10px; background:#f9f9f9; border:1px solid #ccc; border-radius:4px;">
        <h3>📍 クリック地点の情報</h3>
        <p><strong>🗺️ 地形分類:</strong> ${terrainType}</p>
        <p><strong>⚠️ 簡易リスク評価:</strong> ${simpleRisk ? simpleRisk.risk : "情報なし"}</p>
        <p><strong>📢 注意事項・対策:</strong> ${simpleRisk ? simpleRisk.warnings : "情報なし"}</p>
      </div>
    `;

  } catch (err) {
    console.error("地形データの取得に失敗:", err);
    document.getElementById("infoCard").innerHTML = "地形分類: データ取得に失敗しました";
  }
});


document.addEventListener("DOMContentLoaded", async () => {
  // 既存の初期化処理

  // CSVデータを読み込み
  await loadRiskDatabase()

  // 既存の地図初期化処理
})

window.showDetailedRiskInfo = async (lat, lng, terrainType) => {
  const riskAssessment = getDetailedRiskByTerrain(terrainType) || (await assessDisasterRisk(lat, lng, terrainType))

  const infoCard = document.getElementById("infoCard")
  infoCard.innerHTML = `
    <div style="padding: 10px; background: #f9f9f9; border: 1px solid #ccc; border-radius: 4px;">
      <h3>📍 クリック地点の災害リスク情報</h3>
      <div style="margin-top: 8px;">
        <strong>🗺️ 地形分類:</strong> ${terrainType}
      </div>
      <div style="margin-top: 8px;">
        <strong>⚠️ 災害リスク評価:</strong> ${riskAssessment.risk}
      </div>
      <div style="margin-top: 8px;">
        <strong>📢 注意事項・対策:</strong> ${riskAssessment.warnings}
      </div>
    </div>
  `
}

// 地形判別ボタンの処理
document.getElementById("detectTerrainBtn").addEventListener("click", () => {
  isTerrainDetectionMode = !isTerrainDetectionMode
  const btn = document.getElementById("detectTerrainBtn")
  const infoCard = document.getElementById("infoCard")


  if (isTerrainDetectionMode) {
    btn.textContent = "📌 現在地の情報に戻る"
    btn.style.background = "#dc3545"
    infoCard.innerHTML = "地図上の任意の場所をクリックして地形を判別してください"
    infoCard.style.background = "#fff3cd"
    infoCard.style.borderColor = "#ffeaa7"
  } else {
    btn.textContent = "📌 他の場所の災害リスクを判定"
    btn.style.background = "#28a745"
    infoCard.innerHTML = lastCurrentLocationHTML; // 前回の現在地情報を再表示
    infoCard.style.background = "#f9f9f9"
    infoCard.style.borderColor = "#ccc"

     // 以前の地形判別マーカーがあれば削除
    if (terrainMarker) {
      map.removeLayer(terrainMarker)
      terrainMarker = null
    }
  }
})

// 初期表示時に土地条件図の凡例を表示
setTimeout(() => {
  showLegend("landLegendImg")
}, 1000)

// 模擬データ用の関数定義
async function findNearestShelter(lat, lng) {
  return "模擬データ: 最寄り避難所はありません"
}

async function getDisasterHistory(lat, lng) {
  return "模擬データ: 過去の災害履歴はありません"
}
