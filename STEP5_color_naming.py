################################################################################################
# CREAR UNA COLUMNA ADICIONAL SOBRE animal_features_wt_colors.csv CON ETIQUETAS DE COLOR DE CADA COLOR
################################################################################################



"""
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
"""






################################################################################################
# REENFOQUE:
################################################################################################

# El metodo no funciona correctamente, es decir, no vemos que el resultado separe en muchos colores
# y al representarlo, en el negro veo verdes y azules, tonalidades oscuras, mientras que en su bin no hay ni un verde
# Buscando alternativas encuentro el trabajo del grupo de investigación de Joost van de Weijer:
#   https://thoth.inrialpes.fr/people/vandeweijer/color_names.html
# Lo que han hecho es realizar una busqueda en Google (google Images) de "nombre_color + color" y han
# descargado y segmentado las 100 primeras imagenes.
# Luego han entrenado un modelo (PLSA) [2] para estimar la probabilidad de que un color RGB pertenezca a 
# cadauno de los once nombres de color pertenece cada color.

# En la web del link dan un descargable (ColorNaming.tar) que esta implementado en matlab pero contiene un .txt
# llamado "w2c.txt" que contiene 32768 filas con colores RGB (transformados) y las porbabilidades de pertenecer a cada color
# Veo que en la implementación original de matlab (Archivo visible sin matlab "im2c.m") esta explicado como
# transformar los RGB:

        # "index_im = 1+floor(RR(:)/8)+32*floor(GG(:)/8)+32*32*floor(BB(:)/8);"

# Si tomo un color RGB le aplico la transformación explicada en [2] y en el matlab encunetro 
# el indice de la tabla "w2c.txt" (bin) al que pertenece el color en question
# y de ahi puedo ver sus probabilidades de que sea cadauno de los 11 colores, me quedo con la columna que tiene prob mas alta
# y esta es mi etiqueta.

# [2] J. van de Weijer, C. Schmid, J. Verbeek, D. Larlus 
# Learning Color Names for Real-World Applications , 
# IEEE Transactions in Image Processing, 2009.

# 0. Imports:
import pandas as pd
import ast
from math import floor


# 1.Importo el txt como df:
# cd "C:\Users\yagor\OneDrive\Visu poyecto yago"  
w2c_df = pd.read_csv("w2c.txt", sep=" ", header=None)# el separador del txt son espacios, y no tienee header

print(w2c_df.head())
# Veo que me ha importado una ultima columna con NaN (NO deberia estar ahi pq es 15a y deberia tener 3(RGB) + 11(colores))
w2c_df = w2c_df.drop(columns=[14]) 

print(w2c_df.head())
print(w2c_df.shape)

#Añado headers 
# En el documento de matlab ("im2c.m") se da el orden de lso colores, los ponemos en el dataframe despues del RGB para tener las etiquetas.
# % order of color names: black ,   blue   , brown       , grey       , green   , orange   , pink     , purple  , red     , white    , yellow
# color_values =     {  [0 0 0] , [0 0 1] , [.5 .4 .25] , [.5 .5 .5] , [0 1 0] , [1 .8 0] , [1 .5 1] , [1 0 1] , [1 0 0] , [1 1 1 ] , [ 1 1 0 ] };
w2c_df.columns = [
    "R", "G", "B",
    "black", "blue", "brown", "grey", "green",
    "orange", "pink", "purple", "red", "white", "yellow"
]
print(w2c_df.head())



# 2. Cargo el dataset a analizar
animal_features = pd.read_csv("animal_features_wt_colors.csv")
#Me ha petado una vez por NaNs en color
#Pero si no tiene color no me sirve, así que hago dropna antes de nada y elresultado ya no contendrá animales sin color...
animal_features = animal_features.dropna(subset=["color"])


# 3.Calculos de grupo de color:

# Ahora recorremos todas las filas del la columna de "color" del dataset
contador = 0
total = len(animal_features)
lista_color_names = []
for animal_palette in animal_features["color"]:
    # Convertimos el texto srt leido del CSV en una lista
    animal_palette = ast.literal_eval(animal_palette)
    color_names = []
    for color in animal_palette:

        # Esta vez para cada color en RGB calculo con la formula que dan en el matlab ("im2c.m")
        # "index_im = 1+floor(RR(:)/8)+32*floor(GG(:)/8)+32*32*floor(BB(:)/8);"
        # El indice al que corresponde el color en la lista:
        RR = color[0]*255 #multiplico porque lo tenemos en el dataset en RGB normalizado 0-1
        GG = color[1]*255 
        BB = color[2]*255  
        indice_color = floor(RR/8)+32*floor(GG/8)+32*32*floor(BB/8)

        # Extraigo la probabilidad de la fila "indice_color" del dataframe "w2c_df" (de la posicion 4 a la 14)
        probabilidades_color = w2c_df.iloc[indice_color, 3:]
        # De esta serie de probabilidades, me queco con el nombre de la columna (nombre color) de la que tiene mayor probabilidad
        nombre_color_mayor_probabilidad = probabilidades_color.idxmax()

        # Añado el resultado del nombre del color a la lista
        color_names.append(nombre_color_mayor_probabilidad)

    #voy creando una columna con el resultaod:
    lista_color_names.append(color_names)
    #muestro y actualizo contador (progreso)
    contador +=1
    print(contador, "/", total)
    
#Añado la lista calculaca como nueva columna al dataset
animal_features["color_names"] = lista_color_names



################################################################################################
# SIDE TOPIC:
################################################################################################
# Copio los valores de elevacion a la nueva columna
animal_features["elevation_depth_avg_m"] = animal_features["elevation_average_m"]

# Relleno los NaN con los valores negativos de profundidad
animal_features["elevation_depth_avg_m"] = animal_features["elevation_depth_avg_m"].fillna(-animal_features["depth_average_m"])



################################################################################################
# SIDE TOPIC 2:
################################################################################################
# Para ser mas eficientes y cargar menos entradas a p5.js, 
# hago ya aqui limpieza y solo dejo en este df a exportar
# las entradas seleccionadas (columna "selecctionados" == True)
animal_features = animal_features[animal_features["seleccionados"] == True]

#*bonus: Elimino unas imagenes defectuosas que me pasó desapercibida en el proceso:
animal_features = animal_features[animal_features["species"] != "Hippocampus zosterae"]
animal_features = animal_features[animal_features["species"] != "Lycaon pictus"]
animal_features = animal_features[animal_features["species"] != "Cicindela hirticollis"]

################################################################################################
# EXPORT
################################################################################################
#Guardo el resultado como CSV
animal_features.to_csv("animal_features_wt_color_names.csv", index=False)
