# CREAR UNA COLUMNA ADICIONAL SOBRE animal_features_wt_colors.csv CON ETIQUETAS DE COLOR DE CADA COLOR

# Necesitamos una referencia de nombres de colores, encuentro la tabla 1 de este articulo [1]
# En la pagina 8 da una referencia de colores principales (11 nombres de colores) y sus valores RGB
# Puedo usar estos como centroide igual que hariamos en k-means para etiquetar todos nuestros valores RGB
# de la columna "color" del csv "animal_features_wt_colors.csv"
# pongo el resultado en una nueva columna "color_names" e.g.: ["brown", "yellow", "black", "brown", "yellow"] (inventado)

# [1] Dini, S., Ludovico, L. A., Rizzi, A., Sarti, B., & Valero Gisbert, M. J. (2023, November). 
# A web platform to investigate the relationship between sounds, colors and emotions. 
# In International Conference on Computer-Human Interaction Research and Applications (pp. 244-257).
#  Cham: Springer Nature Switzerland. 

#https://air.unimi.it/retrieve/7bc8404d-ca25-407e-891b-5203454baa1d/A_Web_Platform_to_Investigate_the_Relationship_Between_Color_and_Timbre.pdf

 
# Imports
import pandas as pd
import ast
from sklearn.metrics import pairwise_distances_argmin


# Tabla tanscrita del paper [1] con los 11 nombres de colores principales (subjetivo...[1])
# y sus vlaores RGB
# Divido todo /255 para normalizarlo (pq el csv esta en RGB normalizado y para que cuadre, lo he hecho sin y era todo etiquetado en black...)
color_centroids = {
    "red":    [255/255, 0/255,   0/255],
    "orange": [255/255, 165/255, 0/255],
    "yellow": [255/255, 255/255, 0/255],
    "blue":   [0/255,   0/255,   255/255],
    "purple": [128/255, 0/255,   128/255],
    "pink":   [255/255, 192/255, 203/255],
    "green":  [0/255,   255/255, 0/255],
    "brown":  [150/255, 75/255,  0/255],
    "gray":   [128/255, 128/255, 128/255],
    "black":  [0/255,   0/255,   0/255],
    "white":  [255/255, 255/255, 255/255]
}

#cargo la lista de todas las entradas
animal_features = pd.read_csv("animal_features_wt_colors.csv")

#Me ha petado una vez por NaNs en color
#Pero si no tiene color no me sirve, así que hago dropna antes de nada y elresultado ya no contendrá animales sin color...
animal_features = animal_features.dropna(subset=["color"])

#como si fueran centroides y etiquetas de k-means
names = list(color_centroids.keys())
centroids = list(color_centroids.values())

#recorro cada animal/entrada del csv
contador = 0
total = len(animal_features)
lista_color_names = []
for animal_palette in animal_features["color"]:
    # Convertimos el texto srt leido del CSV en una lista
    animal_palette = ast.literal_eval(animal_palette)
    color_names = []
    for color in animal_palette:
        # Como si fuera etiquetar los resultados de k-means (pero sin tener kmeans calculado)
        # https://scikit-learn.org/stable/modules/generated/sklearn.metrics.pairwise_distances_argmin.html
        # Compute minimum distances between one point and a set of points.
        index_min = pairwise_distances_argmin([color], centroids)[0]
        color_name = names[index_min]
        color_names.append(color_name)

    #voy creando una columna con el resultaod:
    lista_color_names.append(color_names)
    #muestro y actualizo contador (progreso)
    contador +=1
    print(contador, "/", total)
    
#Añado la lista calculaca como nueva columna al dataset
animal_features["color_names"] = lista_color_names

#Guardo el resultado como CSV
animal_features.to_csv("animal_features_wt_color_names.csv", index=False)