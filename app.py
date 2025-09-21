from flask import Flask, request, jsonify
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

# -----------------------------
# 1. CSV 読み込みとモデル準備
# -----------------------------
df = pd.read_csv("data/merged_last.csv")

features = ['G04a_002','G04a_003','G04a_004','G04a_006','G04a_010','updown','dist_to_river']

# 標準化 + KMeans
scaler = StandardScaler()
X_scaled = scaler.fit_transform(df[features].fillna(0))

kmeans = KMeans(n_clusters=4, random_state=42)
df['cluster_4'] = kmeans.fit_predict(X_scaled)

mapping_k4 = {
    0: "低地",
    1: "台地・丘陵",
    2: "山地",
    3: "山地"
}
df["landform_estimate"] = df["cluster_4"].map(mapping_k4)

# クラスタごとの既存地形割合
cluster_counts = df.groupby(['cluster_4','landform_name']).size().unstack(fill_value=0)
cluster_totals = cluster_counts.sum(axis=1)
cluster_probs = cluster_counts.div(cluster_totals, axis=0)

# -----------------------------
# 2. 単純ルール関数
# -----------------------------
def simple_rule_landform(point_features):
    elev = point_features['G04a_002']
    updown = point_features['updown']
    slope = point_features['G04a_010']
    dist_river = point_features['dist_to_river']

    if elev <= 100:
        if updown > 20 or slope > 5:
            landform = "台地・丘陵"
        else:
            landform = "低地"
    elif elev <= 300:
        if slope > 10 or updown > 50:
            landform = "丘陵"
        else:
            landform = "台地・丘陵"
    else:
        landform = "山地"
    return landform

# -----------------------------
# 3. 複合判定関数
# -----------------------------
def predict_landform(point_features):
    x_df = pd.DataFrame([point_features], columns=features)
    x_scaled = scaler.transform(x_df)
    cluster_id = kmeans.predict(x_scaled)[0]
    cluster_landform = mapping_k4[cluster_id]

    # 信頼度
    relevant_landforms = cluster_probs.columns[cluster_probs.columns.str.contains(cluster_landform)]
    if len(relevant_landforms) == 0:
        confidence = 50.0
    else:
        confidence = cluster_probs.loc[cluster_id, relevant_landforms].max() * 100

    rule_landform = simple_rule_landform(point_features)
    elev = point_features['G04a_002']
    dist_river = point_features['dist_to_river']

    # 複合判定
    if confidence >= 80:
        final_landform = cluster_landform
        reason = f"KMeans信頼度高 ({confidence}%) → {cluster_landform}"
    elif 50 <= confidence < 80:
        if cluster_landform == "低地" and elev < 50 and dist_river < 500:
            final_landform = "低地（河川近接）"
            reason = f"KMeans: 低地, 標高: {elev}, 河川距離: {dist_river}"
        else:
            final_landform = rule_landform
            reason = f"KMeans: {cluster_landform} ({confidence}%) + 単純ルール: {rule_landform}"
    else:
        final_landform = rule_landform
        reason = f"KMeans信頼度低 ({confidence}%) → 単純ルール: {rule_landform}"

    return final_landform, round(confidence,1), reason

# -----------------------------
# 4. Flask API
# -----------------------------
app = Flask(__name__)

@app.route("/predict_landform", methods=["POST"])
def predict_api():
    data = request.json
    # 必要な特徴量のみ抽出
    point_features = {f: data.get(f, 0) for f in features}
    landform, confidence, reason = predict_landform(point_features)
    return jsonify({
        "landform": landform,
        "confidence": confidence,
        "reason": reason
    })

if __name__ == "__main__":
    app.run(debug=True, port=5000)
