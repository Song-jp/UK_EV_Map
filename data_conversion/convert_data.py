import pandas as pd
import json

df = pd.read_csv('Master_Panel_Data_2011_2025.csv')

# 提取 LAD 级别数据
df_lad = df[df['Geo_level'] == 'LAD']
lad_res = {}
for year, group in df_lad.groupby('year'):
    year_str = str(int(year))
    lad_res[year_str] = {}
    for _, row in group.iterrows():
        area_name = str(row['ONS_geo']).strip().replace(' & ', ' and ')
        pen = row['ev_penetration']
        # 提取渗透率并保留两位小数，如果为空则设为 0.0
        lad_res[year_str][area_name] = round(float(pen), 2) if pd.notna(pen) else 0.0

save_path_lad = r"D:\Users\origami\Desktop\group project\UK_EV_Map\ev_data_lad.json"
with open(save_path_lad, 'w', encoding='utf-8') as f:
    json.dump(lad_res, f, ensure_ascii=False, indent=2)

# 提取 Region 级别数据
df_england = df[df['Geo_level'] == 'Region']
df_others = df[(df['Geo_level'] == 'Country') &
               (df['Country'].isin(['Wales', 'Scotland', 'Northern Ireland']))]
df_all_regions = pd.concat([df_england, df_others])

region_res = {}
for year, group in df_all_regions.groupby('year'):
    year_str = str(int(year))
    region_res[year_str] = {}
    for _, row in group.iterrows():
        area_name = str(row['ONS_geo']).strip().replace(' & ', ' and ')
        pen = row['ev_penetration']
        region_res[year_str][area_name] = round(float(pen), 2) if pd.notna(pen) else 0.0

save_path_region = r"D:\Users\origami\Desktop\group project\UK_EV_Map\ev_data_region.json"
with open(save_path_region, 'w', encoding='utf-8') as f:
    json.dump(region_res, f, ensure_ascii=False, indent=2)

