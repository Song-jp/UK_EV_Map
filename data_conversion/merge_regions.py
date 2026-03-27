import geopandas as gpd
import pandas as pd

try:
    # 将 TopoJSON 和 GeoJSON 转换为统一的几何对象
    england = gpd.read_file('England_region.geojson')
    scotland = gpd.read_file('Scotland_region.geojson')
    wales = gpd.read_file('Wales_region.geojson')
    ni = gpd.read_file('ni_region.geojson')

    # 统一属性字段名为 'RegionName'
    # 前三个文件名字段叫 EER13NM，北爱尔兰的名字段叫 LAD24NM
    england = england.rename(columns={'EER13NM': 'RegionName'})
    scotland = scotland.rename(columns={'EER13NM': 'RegionName'})
    wales = wales.rename(columns={'EER13NM': 'RegionName'})
    ni = ni.rename(columns={'LAD24NM': 'RegionName'})

    # 修复英格兰地区名称不一致的问题
    england['RegionName'] = england['RegionName'].replace({
        'Eastern': 'East of England',
        'Yorkshire and The Humber': 'Yorkshire and the Humber'
    })

    # 剔除无用的冗余字段，只保留几何形状和地区名字
    england = england[['RegionName', 'geometry']]
    scotland = scotland[['RegionName', 'geometry']]
    wales = wales[['RegionName', 'geometry']]
    ni = ni[['RegionName', 'geometry']]

    # 连接地图
    merged_gdf = pd.concat([england, scotland, wales, ni], ignore_index=True)

    # 导出为GeoJSON 文件
    merged_gdf.to_file(r'D:\Users\origami\Desktop\group project\UK_EV_Map\uk_regions_merged.geojson', driver='GeoJSON')

except Exception as e:
    print(f"运行出错：{e}")
