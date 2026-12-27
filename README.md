# Animal-Chromatics
A data visualisation project exploring the colour palettes of animal species and their relationship with the characteristics documented in Animal Diversity Web (ADW)

## Dataset
The data was obtainde from Animal Diversity Web (https://animaldiversity.org/) including the animal characteristics considered relevant for this study toguether with their images for the extraction of its characteristic color palettes.

## Data processing:

### STEP1: Extraction of animal characteristics from ADW HTML files
The script `STEP1_database_creator_from_htmls.py` takes the html file of the result a query from Quaardavark query tool (https://animaldiversity.ummz.umich.edu/quaardvark/) and extracts the table information toguether with the images. The output is a CSV “animal_features.csv”  and a folder “animal_photos” containing the images of the species.

### STEP2: Cleaning and restructuring of the dataset
The dataset resulting from step 1 contains 88 extracted columns with unfolded categories with values Yes or empy. In the scrpit `STEP2_database_processing.py`, these colums are colapsed into 32 colums with mainly categorical variables. Additionally a column with stablishing a score for  processing priority is calculated (in case processing priorisaiton is needed). The result is saved in anew CSV: “animal_features_filtered.csv”  



### STEP3: Background removal and extraction of colour palettes
This script `STEP3_image_processing.py` opens the images listed on “animal_features_filtered.csv” (column image_path contains its path) and applies the rembg algorithm (https://github.com/danielgatis/rembg) to remove the images background. The resulting images are stored in a folder named “animal_photos_no_bkg”.

Example of a background removal:

<img width="560" height="190" alt="image" src="https://github.com/user-attachments/assets/35c558bb-5de0-4c6a-9405-410fbde089b5" />

Subsequently, the images with removed background are processed with clustering algorithm (k-means, scikit learn) to quantize them into 5 bins. The centroids of the clusters define the 5 characteristic colors of the animal. The algorthm is used to predict and label the pixels in the image (closest centroid) and then the proportions are counted to calcualte the percentage of each color in the palette. This information is stored in the variables "color" and "color_percentages", two new columns added to the dataframe. The dataframe is exported as “animal_features_wt_colors.csv”. Additionally, a verification image composed of the image without background and its characteristic pallete is calculated and stored in the folder "Verif".

Example of a verification image (left: segmented animal, right: calculated pallete)

<img width="563" height="235" alt="image" src="https://github.com/user-attachments/assets/003c630d-33cb-4f8f-9583-55f8120ae80d" />
<img width="563" height="235" alt="image" src="https://github.com/user-attachments/assets/6a82c3d4-690d-4532-94b3-62707139f25a" />



### STEP 4: Manual validation and filtering of the extracted palettes
While reviewing the verification images it became obvious that the results needed a visual validation. Therefore, the script `STEP4_image_filtering.py` was created to coordinate this process. When this script is first run, a folder called "verif_pending" is created with first images of each specie. You then need to manually inspect the images and delete from this folder the files that do not meet requirements (based on your human eye). Once all the images have been reviewed, execute the script again an the images will be transfered to "verif_accepted" folder. Additionally the "Verif_pending" folder will be filled again with more images of the same species as the rejected images, if any available. Repeat this process of verificaton and execution untill no more new images appear in "verif_pending". A csv called "registro_eliminadas_manualmente.csv" is created to track the process. Additionally, a new column is created in "animal_features_wt_colors.csv" named "seleccionados" with a True if the image has been selected and a False otherwhise.

Here you can find some examples of images whose palette is not passing the visual inspections. The main causes are:

A) Wrong segmentation:

<img width="460" height="194" alt="image" src="https://github.com/user-attachments/assets/ebeb75df-8f97-4972-8c35-6b41ae7302ad" />

B) Animal framed too small in the image:

<img width="460" height="194" alt="image" src="https://github.com/user-attachments/assets/1c085f55-9f73-44dd-8de4-82eb0691e81b" />

C) Original image in greyscale:

<img width="460" height="194" alt="image" src="https://github.com/user-attachments/assets/63b101d5-5057-4605-8a5b-6004399397e7" />

D) White balance missadjustment:

<img width="460" height="194" alt="image" src="https://github.com/user-attachments/assets/47f2767e-8cb6-48f4-81af-21f9ab1ad0fb" />



### STEP 5: Adding a color_name label to each color in order to group them in the visualization
While working on the visualization, the need to separe the color palette extracted for each animal became obvious. Otherwhise the outcome was pure noise, impossible to analyse and draw conclusions out of it. Therefore, the script `STEP5_color_naming.py` was created to conduct this process.
In this image you can see a preliminary result to get an idea:

<img width="658" height="409" alt="image" src="https://github.com/user-attachments/assets/b33e5d46-ce65-4fb6-8c08-a82338d94b87" />

The new approach consisted of processing each colour individually, grouping colours by category and sorting them by luminosity within each group. To do this, we needed to assign a colour name (color_label) to each RGB value in the dataset. In a first iteration, we found an article describing 11 basic colour names and their corresponding RGB values [1]. We then tried to classify each colour by assigning it to the nearest reference RGB value (similar to the assignment step in k-means). However, the results were rather disappointing. In this iamge you can see how the arangement is not perfect and some dark blues and dark greens, are labeled as black or grey.

<img width="470" height="244" alt="image" src="https://github.com/user-attachments/assets/fd4f1938-da93-4128-b00b-200c87cb7ba2" />


In a second iteration, we found a completely different approach. A research group that had done the work of classifying RGB colors using PLSA classification model trained with images labeled by Google Images searches. As you can see in this image, the boundaries between colour categories are no longer defined by distances to fixed RGB centroids and more closely resemble human colour perception [2]

<img width="846" height="231" alt="image" src="https://github.com/user-attachments/assets/e65820d1-37f1-4d06-a566-9e72a5dfd0c6" />

***Figure.** Boundaries of the eleven basic color categories represented on the Munsell color chart. Adapted from [2] (Fig. 8)*

This research group provides a dataset (*w2c.txt*) containing discrete RGB values (32.768 combiantions) and their probabilities to belong to the different color categories (https://thoth.inrialpes.fr/people/vandeweijer/color_names.html). After aplying the same discretization to the colors in my dataset and selecting for each RGB the most probable color label from the table, the resulting arangement is much more convincing:

<img width="1562" height="393" alt="image" src="https://github.com/user-attachments/assets/18137932-8352-4a8d-b561-906699ac13e2" />

****Note:** Both visualisations use exactly the same RGB data.* 

This script input is the dataset "animal_features_wt_colors.csv". We add a column named "color_names" that contains a list of the color categories for each color in the palet for each animal. We export the result in a new dataset named "animal_features_wt_color_names.csv".

## Visualization:
Visualization has been conducted in p5.js. The visualization departs from the processed dataset `animal_features_wt_color_names.csv`. The main functions are:

### Data processing and representation

- `subset_discrete()`: Groups animals according to the selected categorical variable.
- `subset_continuous()`: Groups animals into sliding windows according to the selected continuous variable.
- `distribution()`: Extracts each colour fragment (the atomic unit of representation) and its attributes: animal index, RGB values, percentage and colour category.
- `order_colors()`: Sorts colour fragments by colour category and luminosity, and calculates the percentage of each colour category.
- `draw_group()`: Draws the colour fragments proportionally to their contribution and stores their coordinates and metadata.
- `distribute_blocks_discrete()`: Calculates the dimensions and positions of categorical groups and draws them.
- `distribute_blocks_continuous()`: Distributes and draws the sliding windows along the continuous axis.
- `draw_color_legend()`: Displays the colour categories and their percentages.
- `draw_histograma()`: Displays the number of animals in each sliding window.

### Controls and interactions

- `controles_visu()`: Creates the variable selector and animal group checkboxes.
- `actualizar_grupos_checkbox()`: Updates the list of selected animal groups.
- `actualizar_visu()`: Updates the visualization according to the current selection and stores a copy of the canvas.
- `masking_color()`: Highlights a selected colour category by masking the remaining colour fragments.
- `animal_info()`: Retrieves and displays the selected animal's image, scientific name, colour and percentage.
- `mouseMoved()`: Detects the cursor position and triggers the corresponding interaction when the selected colour or fragment changes.
- `windowResized()`: Adapts the visualization and controls to changes in screen dimensions.

### Additional functions

- `dibujar_titulo_creditos()`: Displays the title, subtitle, data source and licence.
- `setup()`: Initializes the canvas, loads the dataset and generates the initial visualization.

The result can be seen here: https://yagoraymond.github.io/Animal-Chromatics/visualization/


## Interesting findings:

Add insights/findings once we can explore the visualizations and screenshots.


## References

[1] Dini, S., Ludovico, L. A., Rizzi, A., Sarti, B., & Valero Gisbert, M. J. (2023, November). A web platform to investigate the relationship between sounds, colors and emotions. In International Conference on Computer-Human Interaction Research and Applications (pp. 244-257). Cham: Springer Nature Switzerland.

[2] J. van de Weijer, C. Schmid, J. Verbeek, D. Larlus Learning Color Names for Real-World Applications , IEEE Transactions in Image Processing, 2009.


