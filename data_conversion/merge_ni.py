import pandas as pd
import geopandas as gpd
import json

# 从 CSV 中找出属于北爱尔兰的所有 LAD 名称
df = pd.read_csv('Master_Panel_Data_2011_2025.csv')
ni_lads_df = df[(df['Country'] == 'Northern Ireland') & (df['Geo_level'] == 'LAD')]

# 获取名字列表，并处理 " & " 为 " and "
ni_lad_names = ni_lads_df['ONS_geo'].str.strip().str.replace(' & ', ' and ').unique()
print(f"找到 {len(ni_lad_names)} 个北爱尔兰的 LAD 地区。")

# 读取 2024 版的全英国 LAD 地图文件
gdf = gpd.read_file(r'D:\Users\origami\Desktop\group project\UK_EV_Map\lad2024.geojson')

# 筛选出这 11 个北爱尔兰地区的地理数据 (匹配 LAD24NM 字段)
ni_gdf = gdf[gdf['LAD24NM'].isin(ni_lad_names)].copy()

if len(ni_gdf) == 0:
    print("未能在地图中匹配到北爱尔兰地区，请检查名字字段是否为 LAD24NM")
else:
    print(f"成功提取出 {len(ni_gdf)} 个多边形")

    # 将这些小块融合成一个整体
    ni_gdf['RegionName'] = 'Northern Ireland'
    ni_merged = ni_gdf.dissolve(by='RegionName')

    # 保持和前面大区文件格式一致，重命名属性字段
    ni_merged = ni_merged.reset_index()
    ni_merged['LAD24NM'] = ni_merged['RegionName']  # 名字统一改成 Northern Ireland

    # 只保留关键的几何体和名称字段
    ni_merged_clean = ni_merged[['LAD24NM', 'geometry']]

    # 保存为独立的 GeoJSON 文件
    ni_merged_clean.to_file('ni_region.geojson', driver='GeoJSON')
