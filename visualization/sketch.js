// IMPORTANTE: fijar la versión de p5.js ya que he usado
// loadTable y dice la docu que va a quedar depecated.
// src="https://cdn.jsdelivr.net/npm/p5@2.3.4/lib/p5.js"
// src="https://cdn.jsdelivr.net/npm/p5.sound@0.4.2/dist/p5.sound.min.js"

// IMPORTANTE 2: Usar en el Gear > Loop Protection > off


///////////////////
// VARIABLES GLOBALES
///////////////////


//DISTRIBUCIÓN DE LOS ELEMENTOS:
//*Todo en % de height i width del display (variable)
//Margenes de los bloques representados
const margen_top_pg = 0.20;
const margen_top_mobile_pg = 0.30; //update opcion pantallas mobil <760px
const margen_bottom_pg = 0.10;
const margen_left_pg = 0.05;
const margen_right_pg = 0.05;
//Gaps entre los bloques represntados
const gap_x_pg = 0.04;
const gap_y_pg = 0.08;
//Numero de columnas por bloque
const n_color_cols = 30;
// Altura reservada para la leyenda de cada grupo
const legend_height = 40;


// FORMA DE LOS BLOQUES
// Tras una adaptación libre de los bloques al margen, veo que me quedan muy verticales
// por interpretabilidad los quiero mas apaisados. Por eso añado una constante aspect-ratio minimo
// aspect_tatio = ancho/alto = lo fijo a 3 (para que sea 3 veces mas ancho que alto)
const group_aspect_ratio = 3;



//NOMBRES DE LOS COLORES Y SU ORDEN:
//El criterio de ordenación que he seguido ha consistido en representar primero los colores acromáticos
//(negro, gris, blanco, en este orden para que el blanco no quedara en el borde) y luego seguir con el
//resto, siguiendo el orden del círculo cromático (y del paper del que he sacado la elección de colores
//y sus equivalentes RGB: https://air.unimi.it/retrieve/7bc8404d-ca25-407e-891b-5203454baa1d/A_Web_Platform_to_Investigate_the_Relationship_Between_Color_and_Timbre.pdf
// Empezando por el marron ya que es el predominante.
const color_order = [
  "black", "grey", "white", "brown",
  "orange", "yellow", "green", "blue",
  "purple", "pink", "red"
];


// COLORES ASOCIADOS A LAS ETIQUETAS DE LOS NOMBRES DE LOS COLORES
// Vienen dados en el archivo matlab (leible en "im2c.m") descargado en 
// https://thoth.inrialpes.fr/people/vandeweijer/color_names.html ("google_colors.tar")
// que son del mismo estudio utilizado Color Naming del grupo de investigación Joost van de Weijer

// Para mas detalles del tema ver los comentarios del inicio del archivo "STEP5_color_naming.py"
// y leer [1].

// [1] J. van de Weijer, C. Schmid, J. Verbeek, D. Larlus 
// Learning Color Names for Real-World Applications , 
// IEEE Transactions in Image Processing, 2009.

const reference_colors = {
  black: [0, 0, 0],
  blue: [0, 0, 1],
  brown: [0.5, 0.4, 0.25],
  grey: [0.5, 0.5, 0.5],
  green: [0, 1, 0],
  orange: [1, 0.8, 0],
  pink: [1, 0.5, 1],
  purple: [1, 0, 1],
  red: [1, 0, 0],
  white: [1, 1, 1],
  yellow: [1, 1, 0]
};


//SLIDING WINDOWS PARA VARIABLES CONTINUAS
//Defino aqui el tamaño de la ventana y su slide:
const window_size_pg = 0.10; //10% de todo el dataset en cada ventana
const window_slide_pg = 0.02; //2% de desplazamiento en cada salto

//DEFINO AQUI CUALES SON LAS VARIABLES CONTINUAS
// asi las uso para decidir que funciones se han de usar según el caso
const continuous_variables = [
  "mass_average_g",
  "length_average_mm",
  "elevation_depth_avg_m"
];


//VARIABLES CONTINUAS: EJE X
// Decido manualmente  los valores a representar, lo hago a mano mirando para cada variable:
// sus rangos, sus unidades, su escala y decidiendo
//log10 
const mass_labels = {
  0.1: "0.1 g",
  1: "1 g",
  10: "10 g",
  100: "100 g",
  1000: "1 kg",
  10000: "10 kg",
  100000: "100 kg",
  1000000: "1 t",
  10000000: "10 t",
  100000000: "100 t"
};

//log10
const length_labels = {
  1: "1 mm",
  10: "1 cm",
  100: "10 cm",
  1000: "1 m",
  10000: "10 m"
};

//linear
const elevation_depth_labels = {
  "-2000": "-2000 m",
  "-1000": "-1000 m",
  0: "0 m",
  1000: "1000 m",
  2000: "2000 m",
  3000: "3000 m",
  4000: "4000 m",
  5000: "5000 m"
};


//CONTROLES DE LA VISUALIZACIÓN
//He puesto const y no los podia cambiar luego, han de ser let.
//Estado inicial de los controles:
let condicion_seleccionada = "habitat_regions";

let animal_groups_seleccionados = [
  "amphibians",
  "birds",
  "fish",
  "insects",
  "mammals",
  "reptiles"
];


//DICCIONARIO CON LOS CHECKBOXES DE CADA GRUPO ANIMAL
//Guardamos los checkboxes creados en controles_visu()
//para poder consultar su estado (.checked()) desde actualizar_grupos()
let checkboxes_animales = {};


//IDENTIFICADOR DEL TEMPORIZADOR
//para cancelar actualizaciones pendientes
//al redimensionar la ventana (técnica debounce)
//https://developer.mozilla.org/en-US/docs/Web/API/Window/resize_event
let resizeID;


// GUARDAR COORDENADAS Y METADATOS DE CADA COLOR 
// como variable global, que luego llenamos en la 
// función "distribute_blocks_discrete()"
let coordenadas_grupos = [];

// COORDENADAS DE LEYENDA DE COLOR
// antes eran locales de la función draw_color_legend() pero las tengo que hacer
// globales para utilizarlas en la variable function masking_color() para subrallar
// el color seleccionado.
let coordenadas_color = [];


// COLOR ACTIVO SELECCIONADO
// para la visualización de colores seleccionados en la leyenda, 
// esta variable global recoge el color activo actual hasta este mometno 
// para poder comparar con mouseX, mouseY posición del cursor:
let color_activo = null;
// y para optimización tambien necesito un sitio donde albergar la visu sin masks para no
// recalcular a cada vez
let imagen_base = null;


//FRACMENTO DE VISU SELECCIONADO,
//implementado para que cuando pongas el cursor sobre
//un cuadrado te aparezca un cuadrado con info del animal.
//Inicializamos esta variable global para no recalcular a cada
//mouseMove, si no hay un cambiio
let fragmento_activo = null;





/////////////////
// fn SUBSET DISCRETE
/////////////////
// *¡SOLO sirve para las variables DISCRETAS! Sino mirar Subset Continuous
// Tu le pasas el dataset y una variable por la que filtrar y crea un sub-dataset
// que consiste en un diccionario con cada categoria como clave y los indices que caen en ella
// por ejemplo:
  // groups = {
  //   "herbivore": [0, 3, 7, 12],
  //   "carnivore": [1, 4, 8],
  //   "omnivore": [2, 5, 6, 9]
  // };

function subset_discrete(
  dataset, //dataset a tratar
  condition, //nombre de la condición a filtrar
  ){
  
  //nuevo dataset de grupos donde ir añadiendo resultados
  let groups= {}; 
  
  //extraemos la columna "condition" escogida
  //column tiene estructura de lista de categorias de cada elemento 
  //["['cat1']", "['cat1']", ['cat2']",...n entradas df]  
  let column =  dataset.getColumn(condition);
  //print(column)    

  //MODIFICACIÓN: Añado este filtro para el checkbox:
  //extraemos tambien los grupos_animal al que pertenece cada fila/entrada/animal
  let animal_groups = dataset.getColumn("animal_group");
  
 
  //recorremos todo column y añadimos los indices "i" por categoria definida por column
  //mientras i sea mas pequeño que el número de elementos en columna, 
  for(let i=0; i<column.length; i+=1){

    //MODIFICACIÓN: Añado este filtro para el checkbox:
    //Antes de seguir con los pasos de subset como tal, filtro a solo los animales
    //que estan seleccionados en la lista "animal_groups_seleccionados"
    //ver función "controles_visu()"
    if(!animal_groups_seleccionados.includes(animal_groups[i])){
      continue;
    }

    // Me doy cuenta de un problema: hay animales con mas de una categoria,
    // y estas estan dispuestas en una lista de strings:
    // e.g.  "['herbivore', 'omnivore']"
    // Y a esto se le suma que loadTable ha cargado como string,
    // lo podemos solucionar con JSON.parse() para procesar el string com JSON y transformar a lista
    // el problema es que primero hemos de cmabiar los '' por "" para que sea estrucutra JSON
    // A cada elemento le aplico la transformación de string a lista
    // "['herbivore', 'omnivore']" --> ["herbivore", "omnivore"]
    // *El JSON.parse da error por celdas vacias, pongo un if para saltarlas...
    if (column[i] === "") {
      continue;
      }
    let categories_list = JSON.parse(column[i].replaceAll("'", '"'))
    // Recorro cada uno de los "j" elementos en esta lista
    for (let j=0; j<categories_list.length; j+=1){
      //definimos la categoria como la columna en el indice
      let category = categories_list[j]
      //si category no existe ya en el diccionario
      // https://stackoverflow.com/questions/1098040/checking-if-a-key-exists-in-a-javascript-object
      if(!(category in groups)){
        //creo el diccionario con la entrada
        groups[category] = [i]
        }else{
        //si ya existe, la añado a la lista con key=category
        groups[category].push(i);
        }    
    }  
  }
  // print(groups)
  return groups;
}




/////////////////
// fn SUBSET CONTINUOUS
/////////////////
// Versión subset para variables continuas
// En este caso filtra el dataset para descartar todas las entradas que tienen NaN en la columna (continua) de interés
// Luego como estamos aplicando ventanas móbiles creamos una grupo por cada ventana y seleccionamos las filas (indices) que entran en ella
// y la representación final será como un stacked barchart con N barras (una por ventana).
// NOTA: Un mismo animal pertenece a varios grupos/columnas
// https://dmccreary.github.io/raspberry-pi-stem/sims/moving-average-filter-simulator

function subset_continuous(
  dataset, //conjunto datos
  condition,  //nombre de la variable continua
){
  
  //extraemos la columna "condition" escogida (solo saca la condition y tenemos tambien info de su indice)
  let column =  dataset.getColumn(condition);

  //MODIFICACIÓN: Añado este filtro para el checkbox:
  //extraemos tambien los grupos_animal al que pertenece cada fila/entrada/animal
  let animal_groups = dataset.getColumn("animal_group"); 

  //1. PRIMERA ITERACIÓN: Recorro todos los elementos de la columna y:
  // - 1.1. Elimino los valores vacios ""
  // - 1.2. Aplico logaritmo si son variables con rangos que he visto que lo requieren (prueba eror) --> masa y longitud
  // - 1.3. Calculamos los valores minimos y maximos:
  let variables_validas = []; //guardo indice y valor en una lista de diccionarios.
  let min_val = null;
  let max_val = null;
  for(let i=0; i<column.length; i+=1){

    //MODIFICACIÓN: Añado este filtro para el checkbox:
    //Antes de seguir con los pasos de subset como tal, filtro a solo los animales
    //que estan seleccionados en la lista "animal_groups_seleccionados"
    //ver función "controles_visu()"
    if(!animal_groups_seleccionados.includes(animal_groups[i])){
      continue;
    }
    
    //1.1. Me salto los valores vacios:
    if(column[i] === ""){continue}

    //Transformo de string a valor:
    let valor = Number(column[i]);

    //1.2. En caso de que este valor sea "mass_average_g" o "length_average_mm" le aplico transformación logaritmica(base 10):
    //https://medium.com/@qwertyiopasdffghjkl6578/understanding-javascript-logarithm-with-math-log10-42f1f8571beb
    if(condition === "mass_average_g" || condition === "length_average_mm"){
      valor = Math.log10(valor);
    }

    //1.3. Buscar valores max i min
    if(min_val===null){
      min_val = valor;
      max_val = valor;
    }else{
      if(min_val > valor){min_val = valor}
      if(max_val < valor){max_val = valor}
    }

    //Guardo el resultado en variables_validas:
    variables_validas.push({
      indice_animal:i,
      valor:valor
    });                    
  }

  //2. CALCULO DE TAMAÑOS DE VENTANAS:
  //En las dimensiones de la variable continua

  //2.1 defino rango
  let rango = max_val - min_val;

  //2.2 calculo ancho y slide en funcion de rango y % definidos como constantes al inicio:
  let window_size = rango*window_size_pg;
  let window_slide = rango*window_slide_pg;

  
  //3. CREO LAS VENTANAS:
  //guardo los resultados de los indices delas ventanas aqui:
  let indices_ventanas = []; //lista de diccionarios
  //recorremos de min_val a max_val con un slide de window_slide (n ventanas):
  for(let centro_ventana=min_val; centro_ventana<=max_val; centro_ventana+=window_slide){
    
    //3.1. calculamos los limites de cada ventana:
    let limite_inf = centro_ventana - (window_size/2);
    let limite_sup = centro_ventana + (window_size/2);

    //3.2. calculo que indices de animales entran en esta ventana:
    let indices_animales = []
    //recorremos todos los animales y si su valor entra en rango limites, los incluimos:
    for(animal of variables_validas){
      //miro si el valor del animal esta en rango
      if(animal.valor >= limite_inf && animal.valor <= limite_sup){
        //si lo esta lo añado su inedice a indices_animales
        indices_animales.push(animal.indice_animal);
      }
    }
    //3.3.Guardo los resultados de la ventana y sus indices aqui en un diciconario 
    indices_ventanas.push({
      centro_ventana: centro_ventana,
      limite_inf: limite_inf,
      limite_sup: limite_sup,
      indices_animales: indices_animales
    })
  }
  //la funcion retorna los indices de las ventanas
  return indices_ventanas;
}











/////////////
//// fn DISTRIBUTION
/////////////
// Hemos cambiado el enfoque y no estamos representando animales sino colores de animales
// La unidad indivisible es el color de un animal
// Para cada color de animal hemos de obtener:
  //- indice del animal al que pertenece (fila) para luego poder enseñar su nombre, color y foto
  //- RGB del color (columna "color", contiene lista de 5 colores.)
  //- % del color (columna "color_percentages", contiene lista de 5 colores.)
  //- nombre del color (columna "color_names",  contiene lista de 5 colores.)

//Partimos del output de los indices de los animales (obtenidos tras el subset ya sea subset_discrete o subset_continuous) y del dataset en si.
function distribution(
  dataset, //conjunto de tatos que consultamos
  indices_animales //indices a extraer
){
  //obtengo las columnas donde esta la info a añadir en 3 variables:
  let rgb_column = dataset.getColumn("color");
  let percentages_column = dataset.getColumn("color_percentages");
  let names_column = dataset.getColumn("color_names");

  //Recorro cada indice de "indeices_animales" (animales subset) las diferentes columnas
  //y extraigo la información.
  //Recordemos que cada elemento es una lista con 5 colores a recorrer y añadir:
  let colors = []; //resultado, lista de diccionarios
  for(let i of indices_animales ){

    //Las listas estan dentro un string "[#, #, #, #, #]" 
    //uso JSON.parse para pasar a lsita, igual que en subset_discrete()
    let rgb_list = JSON.parse(rgb_column[i]);
    let percentages_list = JSON.parse(percentages_column[i]);
    let names_list = JSON.parse(names_column[i].replaceAll("'", '"')); //igual que antes en "subset_discrete()" el string contiene comas simples y las necesitamos dobles.

    //dentro cada lista hay 5 colores, recorremos estos 5 indices y extraemos las variables
    for(let j=0; j<5; j+=1){
      //añado a la lista de resultados un diccionario mas:
      colors.push({
        animal_index: i,
        rgb: rgb_list[j],
        percentage: percentages_list[j],
        color_name: names_list[j],
        // CALCULO % GLOBAL
        //Añado un calculo adicional que es el % respecto al total de animales del grupo.
        //Es para luego saber el peso/longitud de este color en el total
        //e.g. si tengo 10 animales, un color con 50% en este animal pesará 5% en el total.
        group_percentage: percentages_list[j]/indices_animales.length,
        // CALCULO DE LA LUMINOSIDAD
        // Lo añado aqui, lo uso en "order_colors()"
        // Formula para determinar la luminosidad de un color en RGB:
        // https://stackoverflow.com/questions/596216/formula-to-determine-perceived-brightness-of-rgb-color
        // sqrt( 0.299*R^2 + 0.587*G^2 + 0.114*B^2
        // Finalmente veo que p5.js tiene una función "lightness()" para determinar la luminosidad, 
        // uso esta: https://p5js.org/es/reference/p5/lightness/
        luminosidad: lightness(color(rgb_list[j]))
      })
      }
    }
  //la función retorna la lista de diccionarios donde cada diccionario es un color extraido
  // con su info (animal_index, rgb, percentage, color_name)
  return colors;
  }







/////////////
//// fn ORDER COLORS (dentro cada grupo)
/////////////
// Esta función toma los colores ya extraidos de todos los animales del grupo (en la función distribution() )
// y los oredena en una nueva lista de colores:
 // - por grupos de color, variable color_name (en el orden de la variable global ordered_colors)
 // - por lumuinosidad (dentro de cada categoria color), de mas oscuro (menor sum rgb) a mas claro. 

//EXTRA: Ya que recorremos todo los colores, aprovecho para calcular los porcentages de cada nombre de color
// esta info la necesito para representarla en el pie de cada bloque, creo un diccionario llamado
// "percentages_color_name" donde se añaden para el grupo que ordenamos los porcentages de cada color presentes
// en este {nombre_color_i:#%, ...} 

function order_colors(colors){

  // Nueva lista de diccionarios de colores ordenados:
  let colores_ordenados = [];

  // Extra: Nuevo diccionario de porcentages de cada color en el grupo evaluado (colors=dicc)
  let percentages_color_name = {};
  
  //recorro todos los nombres de colores en el orden deseado "color_order" (var global)
  for(let nombre_color of color_order){

    //nueva lista dentro de cada grupo de color para guardar ordenado
    let grupo_ordenado = [];

    //Extra: inicializamos también el conteo de porcentage a 0 para ese nombre de color
    percentages_color_name[nombre_color] = 0

    //- 1. primero recorremos todos los colores y solo nos quedamos los que encajan con "nombre_color"
    for(let color_i of colors){
      if(color_i.color_name === nombre_color){
        grupo_ordenado.push(color_i);

        //Extra: Aprovecho el for para acumular el porcentage de cada familia 
        // (sumando al total el ".group_percentage" de cada color)
        percentages_color_name[nombre_color] += color_i.group_percentage;
      }
    }

    //- 2. segundo ordenamos por luminosidad dentro de cada grupo con sort:
    // He buscado como hacer sort de una lista en JS en ascending order en la documentacion
    // Por defecto el orden es ascending, si lo quiero descending:
    // "To memorize this, remember that (a, b) => a - b sorts numbers in ascending order."
    // https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort
    // Le paso a "a" i "b" los argumentos por los que ha de hacer sort del diccionario
    //(es decir .luminosidad)
    grupo_ordenado.sort((a, b) => a.luminosidad - b.luminosidad)
    
    //agregamos el grupo ordenado al resultado final
    //no hago push sino concat pq es una lista el resultado, que quiero concatenar a el resultado global
    colores_ordenados = colores_ordenados.concat(grupo_ordenado);
  }
  // La función retorna los colores "colors" ordenados por grupo y luminosidad: "colores_ordenados"
  // Extra: También retorna los porcentages de cada nombre de color en el grupo, lo he trasnformado a
  // diccionario y modificado donde se lmaba especificando ".colores_ordenados"
  return {
  colores_ordenados: colores_ordenados,
  percentages_color_name: percentages_color_name
  };
}






/////////////
//// fn DRAW GROUP
/////////////
// Dados todos los "colores_ordenados" de un grupo, resultado de order_colors()
// nos representa el bloque con este gurp

// UPDATE: le añado una funcionalidad extra a la función, que retorne "coordenadas_animal"
// que guarda la info de la posición (zona) de cada color dibujado y a que animal
// pertenece y de que gurpo de color es.
// Esto nos permite luego hacer dos cosas interactivas:
//  - Dar info del animal que representa este recuadro de color al colocar el cursor sobre él.
//  - Destacar los recuadros que pertenecen a un nombre de color al poner el cursor encima del %.

function draw_group(
  colores_ordenados, //lista de diccionarios de los colores ordenados
  x, //posición superior izq
  y, //posicion superior izq
  w, //ancho del grid dibujado
  h, //alto del grid dibujado
  n_cols //número de columnas en el grid
  ){
  //Añado esto para no arrastrar problemas con config de bordes de cuadrados
  noStroke();

  // añado la variable "coordenadas_animal", será una lista de diccionarios,
  // uno por rectangulo dibujado, con metadatos de id_animal y grupo de color
  let coordenadas_animal = [];

  //calculamos el ancho de columna con el w y n_cols
  let col_w = w/n_cols;

  //calculo la longitud total disponible para representar todos los colores,
  //es decir: la altura del grid X n_cols
  let longitud_total = h * n_cols;

  //NOS PONEMOS A DIBBUJAR CADA COLOR

  //1. Definimos variables para saber en que columna estamos y que avance en y (vertical) llevamos:
  let col_i = 0; //columna que estamos representando
  let y_i = 0; //posición y dentro el grid (no global)

  //2. Iteramos y representamos cada color:
  for(let color_i of colores_ordenados){

    //2.1 Establecemos/instanciamos que color vamos a dibujar:
    fill(color(color_i.rgb));

  
    //2.2. Calculamos la lingitud del color a representar:
    //como ya hemos calculado "group_percentage" en "distribution()", que es el porcentage de 
    //cada color en el grupo, solo hemos de multiplicar longitud total por este valor para cada color
    // lo añadimos a la variable "longitud_color
    let longitud_color = longitud_total*color_i.group_percentage/100;
  
    //2.3. Miramos corte
    // Tenemos el problema de cuando llegamos a bajo de todo de la columna y no hemos terminado
    // la representación, lo solucionamos con ir quitando de longitud_color hasta que quede a zero:
    let longitud_representada = 0
    while(longitud_representada < longitud_color){
      
      //2.3.1. calculo el espacio disponible en la columna actual
      let espacio_disponible = h-y_i;
      
      //2.3.2. dibujo el color en la columna i
      let x_inicio = x + (col_i*col_w);
      let y_inicio = y + y_i;
      // Hago un min entre la longitud que queda por representar 
      // (longitud_color-longitud_representada) y espacio disponible,
      // ya que si el color a representar es mas corto que el espacio disponible, se represnte este
      let h_a_dibujar = Math.min(longitud_color-longitud_representada, espacio_disponible);
  
      //2.3.3. dibujo el rectangulo en si
      //redondeo para evitar  para evitar lineas que aparecen entre rectangulos
      rect(x_inicio, y_inicio, x_inicio + col_w-x_inicio, h_a_dibujar);
      
      //2.3.4. añadimos el rectangulo dibujado con sus coordenadas y metadatos 
      // para representación interactiva a "coordenadas_animal"
      coordenadas_animal.push({
        x: x_inicio,
        y: y_inicio,
        w: col_w,
        h: h_a_dibujar,
        color_name: color_i.color_name,
        animal_index: color_i.animal_index,
        percentage: color_i.percentage,
        rgb: color_i.rgb
      });
  
      //2.3.5. actualizamos avances
      longitud_representada += h_a_dibujar
      y_i += h_a_dibujar
  
      //2.3.6. en caso que hayamos llegado al dinal de la columna, 
      // saltamos de columna y ponemos y_i arriba de todo otra vez (0)
      if(y_i >= h){
        col_i += 1;
        y_i = 0;
        }
      }
    }
    return coordenadas_animal;
  }





/////////////
//// fn PLOT HISTOGRAMA (continuous var)
/////////////
//Solo para variables continuas, dibuja un histograma de los las ventanas

function draw_histograma(
  df_ventanas, //lista de dicc de las ventanas creadas en subset_continuous()
  x, y, //posición sup-izq histograma
  w, h  // dimensiones histograma
){
  //1. Calculamos ancho de barras (w/n_ventanas)
  let n_ventanas = df_ventanas.length;
  let barra_w = w/n_ventanas;

  //2. Necesitamos la frecuencia maxima para dimensionar las barras, esta definirá "h"
  // lo calculo recorriendo todas las ventanas y actualizando la variable "max_n_animals" si procede
  let max_n_animales = 0;
  for(let ventana of df_ventanas){
    let n_animales = ventana.indices_animales.length;
    if(n_animales > max_n_animales){max_n_animales = n_animales}
  }

  //3. Dibujamos la abrra de cada ventana:
  push()
  fill(0.50); //gris
  stroke(240/255); //Mismo color que el fondo
  strokeWeight(0.5); //Borde fino
  

  //Recorro todas las ventanas
  for(let i=0; i<n_ventanas; i+=1){
    //3.1. Calculo la altura q tendrá la barra en función de h, n_animals y max_n_animals:
    let n_animales = df_ventanas[i].indices_animales.length; //como antes, para cada ventana i
    let barra_h = h*(n_animales/max_n_animales);

    //3.2. Calulo la posicicón de inicio del rectangulo-barra:
    let barra_x = x + (i*barra_w);
    let barra_y = y + (h-barra_h); //es la posición de arriba del grafico menos la diferencia entre altura de barra y h total

    //3.3. Dibujar la barra
    rect(barra_x, barra_y, barra_w, barra_h);
  }
  noStroke(); //cuadrados sin borde
  
  //4. Eje y con N (3 puntos: 0, medio, max)
  
  //Ccaluco una lista con las frecuencias:
  let frecuencias = [0, Math.round(max_n_animales/2), max_n_animales];
  
  //alineado de texto
  textAlign(RIGHT, CENTER);
  
  //tamaño texto
  let text_size = Math.min(w*0.018, 12);
  textSize(text_size);

  //recorro la lista de las frecuencias y las represento en la posición que toca:
  for(let frecuencia of frecuencias){
    //calculo su posición y:
    let posicion_desde_eje_x = h*(frecuencia/max_n_animales); //altura freq a representar desde (0,0)
    let base_y = y + h; //arriba de todo y avanzo hasta la base (0,0)
    let posicion_y_en_global = base_y - posicion_desde_eje_x //desde la base subo la alutra de la frecuencia a representar
    //representar texto en esta coordenada
    text(frecuencia, x - text_size*0.7, posicion_y_en_global); //lo tiramos a la izquierda arbitrariamente
  }
  
  pop(); //fin formato
}









/////////////
//// fn DRAW COLOR LEGEND
/////////////
// Esta función dibuja las leyendas de cada bloque/grupo con la información de cada porcentage
// ("percentages_color_name" calculado en "order_colors(colors)")

function draw_color_legend(
  porcentages_nombre_color, //diccionario de porcentajes de cada nombre de color dentro un grupo
  x, //posición izquierda de la leyenda
  y, //posición superior de la leyenda
  w  //ancho total de la leyenda
  ){
  
  //Calculo el ancho de cada color (tenemos 11 colores seria /11 pero lo hago mirando la cosntante inicial
  //por si nunca lo cambio que quede atuomatizado)
  let color_w = w/color_order.length;

  //Recorro cada color y lo dibujo en su sitio de la leyenda:
  for(let i=0; i<color_order.length; i+=1){
    //Busco el nombre del color y su porcentage:
    let nombre_color = color_order[i];
    let percentage = porcentages_nombre_color[nombre_color]

    //Busco el centro de la celda color_w:
    //x de inicio + celdas anteriores + mitad de la actual
    let centro_x = x + color_w*i + color_w*0.5

    //Defino el color que vamos a representar (RGB)
    //lo busco en la constante (diccionario) inicial que tiene el RGB asociado a cada nombre de colror
    fill(color(reference_colors[nombre_color]))

    //Añado borde gris al color blanco para distinguirlo del fondo
    if(nombre_color === "white"){
      stroke(0.7);
      strokeWeight(0.5);
    }else{
      noStroke();
    }

    //Dibujo un rectangulo de este color, 
    // -ancho: 30% de la celda (trial and error)
    // -inicio x: lo pongo centro -15% w para que este centrado (arbitrario en funcion del ancho)  
    // -inicio y: 15% respecto legend_height de separación del bloque (trial and error)
    // -alto: 10% respecto legend_height de alto (trial and error) 
    rect(centro_x-color_w*0.15, //x
         y+legend_height*0.125, //y
         color_w*0.3, //w
         legend_height*0.10 //h
        )

    //Ahora el texto, definimos globalmente color y alineación y tamaño
    //añado push/pop pq tenia problemas de formatos arrastrados
    push();
    fill(0); //en negro
    textAlign(CENTER, TOP); //texto centrado arriba
    //tamaño texto(f(width)), max 20. (Mismo rational q en distribute_blocks_discrete())
    textSize(Math.min(color_w * 0.28, 12));
    
    //Dibujo los nombres debajo los cuadrados con los colores 
    text(nombre_color, centro_x, y+legend_height*0.3); //y en funcion de legend height 30% para abajo

    //Dibujo los porcentages debajo los nombres de los colores
    //un solo decimal y con % detras
    text(percentage.toFixed(1)+"%", centro_x, y+legend_height*0.6); //y en funcion de legend height 60% para abajo
    pop();

    //BONUS: añado esta variable de las dimensiones de el color en "coordenadas_color"
    // para luego poder usarlos en masking_color()
    coordenadas_color.push({
      x: x + i*color_w,
      y: y,
      w: color_w,
      h: legend_height,
      color_name: nombre_color
    });
    
    }  
  }








/////////////
//// fn DISTRIBUTE_BLOCKS_DISCRETE
/////////////
//La idea de esta función es que llame a draw_group() para los diferentes grupos
//y los distribuya en el espacio de visualización 
//(teniendo en cuneta los márgenes, variable global cosnt del inicio)

//*¡ Esta función esta solo pnesada para variables/grupos discretos (q tienen grupos),
// actualizaré distribute_continuous para variables continuas...

function distribute_blocks_discrete(
  dataset, //dataset a tratar
  condition, //nombre de la condición a filtrar
){

  //1. CALCULO VARIABLES SEPARACIONES
  
  //Calculo los margenes en base a los % definidos en el inicio y los height y width 
  //de la página:
  let margen_top = height*margen_top_pg;
  let margen_bottom = height*margen_bottom_pg;
  let margen_left = width*margen_left_pg;
  let margen_right = width*margen_right_pg;

  //Update: caso pantallas estrechas (mobil) uso margen top mobile
  if(width < 760){margen_top = height*margen_top_mobile_pg}

  
  // Calculo separaciones entre bloques:
  let gap_x = width*gap_x_pg;
  let gap_y = height*gap_y_pg;

  
  //2. LLAMO subset_discrete() Y CREO LOS GRUPOS Y EXTRAIGO SUS VARIABLES
  //llamo la función subset para crear los grupos
  let df_groups = subset_discrete(dataset, condition);

  //número de grupos:
  let n_groups = Object.keys(df_groups).length;

  //extraigo tambien los nombres de los grupos en una lista:
  let group_names = Object.keys(df_groups);


  //3. CALCULO LAS DISTRIBUCIONES DE LOS BLOQUES
  
  //3.1.Distribuyo los grids de cada grupo en el espacio en función del número de grupos:
  
  // Lo hago definiendo la variable "groups_per_row" en función de casuistica grupo y screen size.
  // Reenfoco esta sección con 3 creiterios (nueva representación apaisada ar=3 de grupos):
  // - Representar 2 columnas por defecto
  // - Si hay muchos grupos (>8) representar 3 columnas
  // - Si solo hay un grupo representar 1 columna
  // - Extra: despues de verlo en el mobil: si estamos en mobil (pantalla estrecha <700px) pongo 1 soloa columna
  // [ref_mobile_size] https://getbootstrap.com/docs/5.0/layout/breakpoints/

  //By default:
  let groups_per_row = 2;

  //Solo amplio a 3 si tengo mas de 8 grupos y una pantalla relativamente grande (defino >1500px un poco ensayo error)
  if(n_groups >8 && width > 1500){groups_per_row = 3}

  //En caso de que solo tenga un grupo, pongo una sola columna:
  if(n_groups === 1){groups_per_row = 1}

  //Extra: Caso mobil. Si tengo una pantalla de menos width de 768px(breakpoint tel mobil medio) [ref_mobile_size] pongo solo 1 columna
  if(width < 760){groups_per_row = 1}
  

  // 3.2. Calculo el numero de filas necesarias en función de "groups_per_row" y "n_groups"
  // uso Math.ceil para redondear hacia arriba (numero entero)
  let group_rows = Math.ceil(n_groups/groups_per_row);


  //3.3. Defino el ancho de cada grupo en base al margen y numero de grupos
  let group_width = (width - margen_left - margen_right
                     - (groups_per_row-1)*gap_x)/groups_per_row;
  
  //3.4. Calculo el alto de cada bloque/grupo 
  //Inicialmente era solo con espacio disponible, lo he mejorado para quedarnos con el minimo
  //entre este y el widht/aspect ratio (que es la altura para respetar el aspect ratio desado, 
  //constante definida al inicio)
  let altura_disponible = (height 
                      - margen_top 
                      - margen_bottom 
                      - (group_rows-1)*gap_y
                      - group_rows*legend_height)
                      /group_rows;
  
  let group_height = Math.min(altura_disponible, group_width/group_aspect_ratio);

  //3.5. Update: Scroll vertical en pantalla estrecha (mobil)
  // refefino canvas size que no sea en funcion del screen size
  // y que sea una altura en función del grup_height
  // y preservamos el aspect ratio que queremos en cada bloque
  
  if(width<760){
    //fijo la altura de cada grupo en función del aspect ratio definido
    group_height = group_width/group_aspect_ratio;
    //calculo la altura del canvas sumando los n_grupos, leyenda y margen
    //asumimos que tendremos 1 sola columna (con <760px)
    let altura_canvas = margen_top + margen_bottom
      + group_rows*(group_height + legend_height)
      + (group_rows-1)*gap_y;
    //hago rezise de canvas con estas diemnsiones
    resizeCanvas(width, Math.max(windowHeight, altura_canvas));
    //me ha quitado el color de fondo asi que lo pongo otra vez
    background(248/255);
  }
    
  
  //4. UNA VEZ ESTA CALCULADO TODAS LAS DIMENSIONES LLAMO LA FUNCIÓN GRID n_groups VECES
  //PARA REPRESENTAR LOS ANIMALES:
  for(let i=0; i<n_groups; i+=1){
    
    //4.1. Calculo coordenadas X,Y en cada caso:
    // - Primero calculamos la posición de columna y fila que le toca:
    let col = i%groups_per_row;
    let row = Math.floor(i/groups_per_row);
    // - Seguidamente calculamos la posición superior izquierda del grid en base a estas:
    let x = margen_left  + col*(group_width + gap_x)
    let y = margen_top  + row*(group_height + legend_height + gap_y)
    
    //4.2. Extraigo los fragmentos de color de los animales del grupo actual.
    // Le paso a distribution() el dataset original y la lista de indices
    // de los animales del grupo (df_groups[group_names[i]]), obtenida
    // previamente mediante subset_discrete().
    // La función retorna una lista de diccionarios, uno por fragmento
    // de color, con sus valores RGB, porcentajes y metadatos.
    let colors = distribution(dataset, df_groups[group_names[i]]);

    //4.3. Antes de representar, ordeno por colores y por luminosidad los resultados
    // de la operacion anterior
    // *Modif: Ahora order colors calcula un diccionario, del que he de sacar el objeto "colores_ordenados",
    // ya que he añadido el calculo de porcentages de cada color_name en la misma función.
    let resultado_ordered_colors = order_colors(colors);
    let ordered_colors = resultado_ordered_colors.colores_ordenados;
    
    
    //4.4. Llamo la función draw_group() con todo lo calculado (Representar cada bloque):
    
    // MODIFICACIÓN: le asigno un nombre de variable (Temproal) y luego lo guardo en la variable global "coordenadas_grupos"
    let coordenadas_color = draw_group(
      ordered_colors,
      x, y,
      group_width, group_height,
      n_color_cols
      )

    // Actualizo la variable coordenadas_grupos con este grupo
    coordenadas_grupos.push({
      nombre_grupo: group_names[i],
      x: x,
      y: y,
      w: group_width,
      h: group_height,
      fragmentos: coordenadas_color
    });


    //4.5. Añado un titulo de cada grid 
    //(con el nuúmero de elementos del grupo entre parentesis)
    //Normalmente me dejo el push/pop pero esta vez hay 2 formatos e influye...
    push();
    fill(0); //color negro
    let text_size = Math.min(group_width * 0.05, 18); //tamaño texto(f(width)), max 20.
    let n = df_groups[group_names[i]].length; //tamaño del gruop
    textSize(text_size); //tamaño texto
    text(group_names[i] + " (n = " + n + ")", x, y-10)
    pop();

    //4.6. Dibujo la leyenda para cada bloque llamando a la función "draw_color_legend()"
    
    // primero extraigo los porcentages de cada color_name para este gruopo
    // es el regundo return de "order_colors()" almacenado en "resultado_ordered_colors"
    let percentages_color_name = resultado_ordered_colors.percentages_color_name;

    //Limito el ancho de la leyenda a 650px (Trial and error) 
    //porque en la pantalla full screen me parecia execisvamente disperso
    //y calculo x para que siempre quede centrada en el bloque
    let legend_width = Math.min(group_width, 700);
    let legend_x = x + ((group_width - legend_width)/2)

    //y con esta lista de porcentages y las posiciones ya puedo llamar a la función de la leyenda 
    draw_color_legend(
      percentages_color_name,// = diccionario de porcentajes de cada nombre de color dentro un grupo
      legend_x, // x = posición izquierda de la leyenda
      y + group_height, // y = posición superior de la leyenda
      legend_width// w = ancho total de la leyenda
      )
    }
}







/////////////
//// fn DISTRIBUTE_BLOCKS_CONTINUOUS
/////////////
//Versión distribute blocks para VARIABLES CONTINUAS
//La idea de esta función es que llame a draw_group() para los diferentes bins
//representando los colores ordenados por tonalidades.
//(teniendo en cuneta los márgenes, variable global cosnt del inicio)

function distribute_blocks_continuous(
  dataset, //dataset a tratar
  condition, //nombre de la condición a filtrar
){

  //1. CALCULO VARIABLES SEPARACIONES
  
  //Calculo los margenes en base a los % definidos en el inicio y los height y width 
  //de la página:
  let margen_top = height*margen_top_pg;
  let margen_bottom = height*margen_bottom_pg;
  let margen_left = width*margen_left_pg;
  let margen_right = width*margen_right_pg;

  //Update: caso pantallas estrechas (mobil) uso margen top mobile
  if(width < 760){margen_top = height*margen_top_mobile_pg}

  //2. LLAMO subset_continuous() Y CREO LAS VENTANAS Y EXTRAIGO SUS VARIABLES
  //llamo la función subset para crear las ventanas
  let df_ventanas = subset_continuous(dataset, condition);

  //número de ventanas:
  let n_ventanas = df_ventanas.length;

  //3. CALCULO LAS DISTRIBUCIONES DE LAS VENTANAS
  
  // En variables continuas todas las ventanas las representamos en una única fila, 
  // sin separaciones entre ellas,
  // Distribuyo las barras (bloques) de cada ventana en un espacio fijo
  // Calculamos:

  //3.1. Ancho de la ventana (en funcion de espacio disponible y n_ventanas)
  let ventana_w = (width - margen_left - margen_right)/n_ventanas;

  //3.2. Altura de ventanas
  // Considero que debajo ha de caber un histograma, dejo un 15% del espacio para el
  let ventana_h = (height - margen_top - margen_bottom)*0.85;
  

  //4. REPRESENTAR LAS n_VENTANAS (llamando la función draw_groups() n veces)

  for(let i=0; i<n_ventanas; i+=1){
    
    //4.1. Calculo coordenadas X,Y en cada caso:
    let x = margen_left  + (i*ventana_w)
    let y = margen_top 
    
    //4.2. Extraigo los fragmentos de color de los animales de la ventana actual.
    // Le paso a distribution() el dataset original y la lista de indices
    // de los animales de la ventana (df_bventanas[i].indices_animales), obtenida
    // previamente mediante subset_continuous().
    // La función retorna una lista de diccionarios, uno por cada color de animal
    // , con sus valores RGB, porcentajes y metadatos.
    let colors = distribution(dataset, df_ventanas[i].indices_animales);

    //4.3. Antes de representar, ordeno por colores y por luminosidad los resultados
    // de la operacion anterior
    // *Modif: Ahora order colors calcula un diccionario, del que he de sacar el objeto "colores_ordenados",
    // ya que he añadido el calculo de porcentages de cada color_name en la misma función.
    let resultado_ordered_colors = order_colors(colors);
    let ordered_colors = resultado_ordered_colors.colores_ordenados;
    
    
    //4.4. Llamo la función draw_group() con todo lo calculado (Representar cada ventana):
    let coordenadas_color = draw_group(
      ordered_colors,
      x, y,
      ventana_w, ventana_h,
      1 //n_color_cols
      )


    //4.5. EXTRA: aprovecho para guardar las coorednadas de grupo en cada color
    //Solo para el filtro de identificación de posición de mouse en bloque por eficiencia
    coordenadas_grupos.push({
      x: x,
      y: y,
      w: ventana_w,
      h: ventana_h,
      fragmentos: coordenadas_color
    });
  }

  
  //5. REPRESENTAR VALORES DEL EJE X:

  //5.1. Calculo la posicion en eje y (altura) de los valores a representar
  let y_eje = margen_top + ventana_h;
  
  //5.2. Obtengo los limites del rango consultando el primer y ultimo valor de ".centro_ventana"
  let min_x = df_ventanas[0].centro_ventana;
  let max_x = df_ventanas[n_ventanas-1].centro_ventana;

  //5.3. En función de la condición que este trabajando,
  //cargo axis labels de las constantes del inicio:
  if(condition === "mass_average_g"){axis_labels = mass_labels}

  if(condition === "length_average_mm"){axis_labels = length_labels}

  if(condition === "elevation_depth_avg_m"){axis_labels = elevation_depth_labels} 

  //5.4. Recorro las etiquetas de axis_labels y calculo su posición y represento:
  for(let label of Object.keys(axis_labels)){
    
    //extraigo del diccionario el nombre del label que queremos representar
    let label_name = axis_labels[label];

    //el label es un string, lo paso a valor
    label = Number(label);

    //en caso que la escala sea log, calculo el valor del label en log para representarlo
    if(condition === "mass_average_g" || condition === "length_average_mm"){label = Math.log10(label)}

    //calculo la posición relativa del valor dentro del rango (normalizando de 0 a 1):
    let posicion_norm = (label - min_x)/(max_x - min_x)

    //calculo la coordenada x con la posición normalizada y el ancho de ventana (teniendo en cuenta margen)
    //*sumo ventana_w/2 al ver que queda desplazado, hay que considerar que min_x es el centro de la ventana.
    let ancho_total_ventanas = (n_ventanas-1)*ventana_w
    let x_eje = margen_left + (ventana_w/2) + posicion_norm*ancho_total_ventanas

    //represento el texto en la posicion calculada
    push();
    fill(0);//negro
    textAlign(CENTER, TOP);
    let text_size = Math.min(ancho_total_ventanas*0.12, 14);//en funcion de screen size
    textSize(text_size); 
    text(label_name, x_eje, y_eje + text_size*0.7); //desplazo un % a ojo
    pop();
  }  

  //6. LLAMAR PLOT HISTOGRAMA:
  //para representar istograma:
  //6.1 dejamos una separacion con el plot de colores:
  let gap_histograma = height*0.05; //ensayo error

  //6.2. calculo las posiciones y dimension de histograma:
  let histograma_x = margen_left;
  let histograma_y = margen_top + ventana_h + gap_histograma; //en base a la altua de la ventana (colores) y gap y margen
  let histograma_w = width - margen_left - margen_right; //igual que el plot de colores
  let histograma_h = height - margen_top - ventana_h - gap_histograma - margen_bottom;
  
  //6.3. llamo a la funcion draw_histograma() con las coordenadas calculadas para representar.
  draw_histograma(
    df_ventanas,
    histograma_x,
    histograma_y,
    histograma_w,
    histograma_h
  );
}

  


/////////////
//// fn DIBUJAR TÍTULO Y CRÉDITOS
/////////////
function dibujar_titulo_creditos(){
  //1. calculamos dimenstiones:
  let x = width*margen_left_pg;
  let y = windowHeight*0.025; //2.5% arbitrario
  let w = width*(1-margen_left_pg - margen_right_pg)

  //2. Parametros ajuste
  push();
  noStroke();
  textAlign(LEFT, TOP);

  //3. Dibujar tituol  
  fill(0); //negro
  textWeight(700); //gruesa
  let title_size = Math.min(width*0.03, 30); //fn de width y con un minimo.
  if(width < 760){title_size = Math.min(width*0.05, 30)} //csdo mobil
  textSize(title_size);
  text("¿Qué patrones encontramos en los colores de los animales?", x, y, w);
  
  //4. Dibujar subtítulo

  //4.1
  //Update para casos de pantallas estrechas (mobil), 
  //para que no solapen cuando salta de linea
  let y_subtitulo = y + title_size*1.5;
  if(width < 760){y_subtitulo = y + title_size*2.5}
  
  //4.2.
  fill(0.3); //gris muy oscuro
  textWeight(200); //fina
  textStyle(ITALIC);
  let subtitle_size = Math.min(width*0.03, 17);
  textSize(subtitle_size);
  text("Explora cómo varía la composición cromática de los animales según sus características físicas, su hábitat y su comportamiento.",
    x, y_subtitulo, w
  );

  //5. Fuente y licencia:
  fill(0.3);//gris oscuro
  
  textSize(Math.min(width*0.028, 12));
  let y_creditos = height - windowHeight*margen_bottom_pg*0.8;
  textAlign(RIGHT, BOTTOM);
  text(
    "Fuente: Animal Diversity Web (ADW), procesada.   Licencia: CC BY-NC-SA 3.0.",
    width*(1-margen_right_pg), //x
    height - windowHeight*0.015 //y
    );
  //RECORDATORIO!!!
  //poner links quando lo pase a HTML
    // Animal Diversity Web (ADW): "https://animaldiversity.org/"
    // procesada: "https://github.com/YAGORAYMOND/Animal-Chromatics"
    // CC BY-NC-SA 3.0.: "https://creativecommons.org/licenses/by-nc-sa/3.0/"
  pop();
}






/////////
//fn ACTUALIZAR VISU
/////////
// La llamamos cada vez que cambiamos un control en controles visu
// o cuando redimensionamos screen size
// y recalcula las funciones que hacen la representación n SETUP

function actualizar_visu(){

  //MODIFICACIÓN: Reinicio la variable global coordenadas_grupos 
  //ya que sino se queda las antiguas coordenadas de los grupos y no cuadra la interacción de % y zonas
  coordenadas_grupos = [];

  //BONUS: reseteo la variable coordenadas_color cada vez q se usa para una nueva
  //config de variables
  coordenadas_color = [];

  
  //1. Recalcular el tamaño de visualizacion 
  //(esto es para cuando la llamamos despues de cambiar dimesniones de pantalla
  // en función windowResized())
  resizeCanvas(windowWidth, windowHeight);
  background(240/255);

  //1.bis. Extra:
  //pongo una "excepcion" por si no hay ningun grupo seleccionado para que no pete
  // (me ha petado...)
  if(animal_groups_seleccionados.length === 0){
    dibujar_titulo_creditos();
    return;
  }

  //2. Llamar a la función distribute_blocks() que recalculan graficos:
  //Hago un caso para variables continuas y otro para discretas:
  if(continuous_variables.includes(condicion_seleccionada)){
    distribute_blocks_continuous(df,condicion_seleccionada)
  }else{
    distribute_blocks_discrete(df,condicion_seleccionada)
  }

  //3. Volver a dibujar titulo y creditos
  dibujar_titulo_creditos()

  //Extra. Guardo una copia de la visualización sin mascaras con get() 
  //para luego poderla usar en actualizar_visu() en caso de salir de la posición del mouse de mask
  //asi evito recalculos (optimización):
  //https://p5js.org/reference/p5/get/
  imagen_base = get();

}





/////////
//fn ACTUALIZAR GRUPOS CHECKBOX
/////////
//cada vez que clicamos o desclicamos un checkbox, llamamos a esta función para que 
//actualice la varuable "animal_groups_seleccionados" que contiene los grupos de animales
//seleccionados en ese momento 
//basado en: https://p5js.org/es/reference/p5/changed/
function actualizar_grupos_checkbox(){
  //Reinicio la lista de grupos seleccionados
  animal_groups_seleccionados = [];
  //Recorro todos los checkboxes
  for(let group of Object.keys(checkboxes_animales)){
    //si el checkbox esta a true lo añado a la lista
    if(checkboxes_animales[group].checked() === true){
      animal_groups_seleccionados.push(group);
    }
  }
}







/////////
//fn CONTROLES DE VISU
/////////
// Creamos los controles para seleccionar variable respecto a la cual agrupar
// en la visualización y filtro de que tipos de animales representar.
function controles_visu(){

  //0. DEFINIR POISICIONES DE CONTROLES
  let x = width*margen_left_pg;
  let y = windowHeight*0.13; //13% de arriba, justo debajo titulo (ajustado prueva error)
  
  //adaptamos a caso con pantalla (header baja mas)
  if(width<760){y=windowHeight*0.18}

  //1. SELECTOR DESPLEGABLE: https://p5js.org/reference/p5/createSelect/
  
  //1.1. Definir/diseñar selector
  // instanciamos:
  let selector = createSelect();
  // añadimos las opciones (nombres limpios) y valores (nombres variable tabla)
  
  //Variables fisicas
  selector.option("Masa corporal", "mass_average_g");
  selector.option("Longitud corporal", "length_average_mm");
  selector.option("Elevación / profundidad", "elevation_depth_avg_m");
  //Hábitat y distribución geografica
  selector.option("Hábitat", "habitat_regions");
  selector.option("Región biogeográfica", "biogeographic_regions");
  selector.option("Bioma terrestre", "terrestrial_biomes");
  selector.option("Bioma acuático", "aquatic_biomes");
  selector.option("Humedales", "wetlands");
  //Comportamiento
  selector.option("Dieta", "primary_diet");
  selector.option("Periodo de actividad", "activity_periods");
  selector.option("Tipo de locomoción", "movement_types");
  selector.option("Hábitos de vida", "living_habits");
  selector.option("Movimientos estacionales", "seasonal_movements");
  selector.option("Dormancia", "dormancy");
  selector.option("Comportamiento social", "social_behaviors");
  
  // definimos la selected option by default:
  selector.selected(condicion_seleccionada) //definida en variables iniciales

  
  //1.2. Dimensionar y Posicionar el selector
  //dimensionar
  let selector_w = 190; //Ancho en px, trial and error para que quepan los nombres
  selector.style("width", selector_w + "px");
  //posicionar
  selector.position(x, y);
  

  
  //1.3. Actualizar la variable seleccionada cuando cambiamos el selector
  // sigo este ejemplo: https://p5js.org/reference/p5.Element/changed/
  // Vuelvo a llamar la función 
  selector.changed(function(){
    //Cada vez que cambia, llamo a la función actualizar_visu()
    condicion_seleccionada = selector.value();
    actualizar_visu() //no hace falta pasarle condiccion_seleccionada() pq es var global.
  });


  //2. CHECKBOX GRUPOS DE ANIMALES
  //Sigo este tutorial: https://p5js.org/reference/p5/createCheckbox/
  
  //2.1. Creo un diccionario con los nombres de los diferentes grupos y
  //su equivalente nombre de categroia de la columna "animal group" del dataset
  let grupos_animales = {
    amphibians: "Anfibios",
    birds: "Aves",
    fish: "Peces",
    insects: "Insectos",
    mammals: "Mamíferos",
    reptiles: "Reptiles"
  };

  //2.2. calcular posiciones de los checkpoints:
  //hago 6 columnas (es decir 1 fila con 6 checkboxes)
  let n_cols = 6
  //excepto si es pantalla de mobil q entoncescreo 2 columnas (quedará 3filasx2cols)
  if(width<760){n_cols=2}

  //también calculo el ancho total disponible (selector + checkbox):
  let total_w = width*(1-margen_left_pg-margen_right_pg)
  
  //y defino los gaps (arbitrarios) mucho fine tune en esto..
  let gap_selector = width*0.08;
  let gap_checkbox_y = 25; //gap entre checkpoints

  //calculo el ancho disponible para los checkbox
    let checkboxes_w = (total_w - selector_w - gap_selector);
  let checkbox_w = Math.min(checkboxes_w/n_cols, 110); //la limito a 110px sino en full screen me queda super desperdigado
  
  //2.3. recorro la lista grupos_animales y creo un checkbox para cada uno:
  let i=0;
  for(let group of Object.keys(grupos_animales)){
    //busco el nombre de checkbox
    let nombre_checkbox = grupos_animales[group];
    let checkbox = createCheckbox(
      nombre_checkbox, 
      animal_groups_seleccionados.includes(group)); //true es para que por defecto la casilla este marcada
    // Update: lo sustituyo por una busqueda en 
    // "animal_groups_seleccionados"
    // asi sigue actualizado siempre que se llama
    // la función windowResized()

    //pasar de times new roman a Arial (checkbox.style, HTML)
    checkbox.style("font-family", "Arial"); 
    checkbox.style("font-size", "14px"); //ajusto size 
    checkbox.style("accent-color", "#333333"); //y color blue > gris oscuro

    //calculo coordenadas del checkbox
    //para calcular la columna hago en función de i el residuo de la dividión.
    //asi si n_cols es 6 me sale igual que i, pero si n=2 me sale 0 1 0 1 alternadamente.
    let col = i%n_cols; 
    //calculo filas como división de i entre columnas redondeado hacia abajo.
    let row = Math.floor(i/n_cols);

    //calculo x e y para cada posición i:
    let checkbox_x  = x + selector_w + gap_selector + (col*checkbox_w);
    let checkbox_y = y + row*gap_checkbox_y;

    //posiciono el checkbox
    checkbox.position(checkbox_x, checkbox_y)
  
  //2.4. Guardo el checkbox en el diccionario global
  checkboxes_animales[group] = checkbox;

  //2.5. Actualizo la visualización cada vez que se modifica un check:
  //Cuando hay un cambio, se llama a catualizar checkbox y visu luego
  checkbox.changed(function(){
    actualizar_grupos_checkbox();
    actualizar_visu();
    });

  i+=1;
    
  }
}




/////////
//fn WINDOW RESIZEED
/////////
// Funcion para acualizar la visualización cada vez
// que cambias las diemsniones de la pantalla:
// https://p5js.org/reference/p5/windowResized/
// https://developer.mozilla.org/en-US/docs/Web/API/Window/resize_event
// https://alvarotrigo.com/blog/firing-resize-event-only-once-when-resizing-is-finished/

function windowResized(){

  //cancelamos la ejecución anterior
  clearTimeout(resizeID);

  //función que llama a removeelements(), 
  //actualizarvisu() y vuelve a crear los controles
  //en las nueva posición controles visu()
  //Cada vez que hacemos windowResized()
  resize_timer = setTimeout(function(){
    removeElements();
    actualizar_visu();
    controles_visu();
  }, 300); //pongo 300 ms para esperar si seguimos actualizando tamaño
}




/////////
//fn MASKING COLOR
/////////
// Esta función usa la variable global "coordenadas_grupos" para una vez el usuario ponga
// el cursor encima un campo de % de color, selecciona el color en cuestion en la visu
// y lo resalta mediante enmascarar el resto de la pantalla.
function masking_color(nombre_color){

  //config mask
    push();
    noStroke();
    fill(248/255, 0.70); //mismo gris que el fondo pero con transparencia 95%
  
  //*Cambio un poco el enfoque para optimizar, voy recorriendo por columna y no por elemento,
  // de forma que acumulamos la coordenada y hasta que hay un cambio. Así no dibujamos miles de cuadrados.

  //Recorremos todos los bloques/grupos:
  for(let grupo of coordenadas_grupos){

    //instancio mascara
    let mascara = null;
    
    //para cada bloque recorro todos los fragmentos de color:
    for(let fragmento of grupo.fragmentos){
      
      //indico que color esta seleccionado:
      let seleccionado = fragmento.color_name === nombre_color;
      
      //1. Si cambiamos de columna o de tipo de selección,
      //dibujamos el rectángulo acumulado
      if(mascara !== null){
        if(fragmento.x !== mascara.x || seleccionado !== mascara.seleccionado){
          rect(mascara.x, mascara.y, mascara.w, mascara.h);
          mascara = null;
        }
      }

      //2. Si empezamos un nuevo rectángulo, calculamos la nueva msacara
      if(mascara === null){
        mascara = {
          x: fragmento.x,
          y: fragmento.y,
          w: fragmento.w,
          h: fragmento.h,
          seleccionado: seleccionado
        };

        //2.1. Definimos el formato (mascara blanca o remarcar borde) según si está seleccionado o no
        //Si es color selecionado --> borde negro
        if(seleccionado){
          noFill();
          stroke(0); //sin relleno
          strokeWeight(0.5); //borde negro
        //si es color no selsccionado --> mascara translucida
        }else{
          noStroke();
          fill(248/255, 0.70); //mascara blanca transparente
        }
    
      }else{
        //2.2. Si seguimos en el mismo rectángulo, acumulamos altura
        mascara.h += fragmento.h;
      }
    }

      //3. Dibujo el último rectángulo acumulado
      if(mascara !== null){
        rect(mascara.x, mascara.y, mascara.w, mascara.h);
      }
  }

  //4. Resalto el color de la leyenda con un cuadrado transparente pero con reborde negro
  //config highlight negro nombre color
  noFill();
  stroke(0);
  strokeWeight(0.5); //linea gris

  for(let celda of coordenadas_color){
    if(celda.color_name === nombre_color){
      rect(celda.x, celda.y, celda.w, celda.h, 10); //el ultimo parametro redondea los bordes radio = 10px
    }
  }
  pop()
}





/////////
//fn ANIMAL INFO
/////////
// Función que se llama en mouseMoved() cuando colocamos cursor
// encima de un fragmento(animal) de la visualización
// Esta recupera el nombre del CSV y busca su URL en el directorio
// https://github.com/YAGORAYMOND/Animal-Chromatics/tree/main/verif_accepted
// Donde cada imagen contiene el nombre del animal (mas añadidos constantes)
// Y representa la imagen junto con el nombre del animal y un rectangulo del color seleccionado.

//sigo esta docu para cargar imagenes de un repo
// https://p5js.org/reference/p5/loadImage/

async function animal_info(fragmento){

  // 1. RECUPERAR ANIMAL, PATH, INFO
  // 1.1. index
  // al inicio la fn recibia el nombre del animal pero la modifico para que reciba
  // el diccionario "fragmento", creada en draw_group() punto 2.3.4.
  // (y que también usamos en masking_colors()) 
  // contienen info del fragmento (coordenadas, animal_index, rgb, entre otras.)
  // Recupero el indice del animal del framgnero:
  let animal_index = fragmento.animal_index;

  //1.2. nombre animal
  //Recuperamos el nombre del animal a partir de animal_index:
  //(lo sacamos direcatetne del dataframe original consultando posicion fila 
  // indice buscado y la columna de los nombres del animal "species")
   let nombre_animal = df.getColumn("species")[animal_index];
  //Recuperamos la url de la foto

  //1.3. url 
  //obtengo el image path original 
  //ejemlo: animal_photos\Hyperolius_viridiflavus_1.jpg
  let image_path = df.getColumn("image_path")[animal_index];//path original image (Termina en .jpg)
  //elimino el path "animal_photos\" original
  image_path = image_path.replace("animal_photos\\", "");
  //recalculo el nombre actual quitando ".jpg" y añadiendo "_no_bkg_verif.png"
  image_path = image_path.replace(".jpg", "_no_bkg_verif.png");
  //definir url de la foto (base con nombre animal y añadido de procesamiento, 
  //ver repo https://github.com/YAGORAYMOND/Animal-Chromatics/tree/main/verif_accepted)
  let url_foto = 
    "https://raw.githubusercontent.com/YAGORAYMOND/Animal-Chromatics/main/verif_accepted/" + image_path
  //print(url_foto) //test


  //2. Cargar imagen
  //cargar la imagen de la url
  // https://p5js.org/reference/p5/loadImage/
  img = await loadImage(url_foto)

  //aqui teniamos un problema, que se acumulaban las fotos sbre las que pasabamos
  //pongo un if mirando que concida el fragmento con el activo, para que si pasados
  //el tiempo q tarda en cargar la imagen ya no estamos alli, no haga la representación
  //Compruebo que el cursor sigue sobre el mismo fragmento
  if(fragmento !== fragmento_activo){
    return;
  }
  
  //3. Representar imagen:
  //3.1. Dimensiones y posición (TEST)

  let foto_w = 1000/3;
  let foto_h = 400/3;
  let cuadro_w = foto_w+10;
  let cuadro_h = foto_h+60;
  let margen = 15;

  //por defecto hago aparecer la info a la rececha del cursor
  let x = mouseX + margen;
  let y = mouseY;

  //si no cabe modifico X para que salga a la izq
  if(x + foto_w + 10 > width){
    x = mouseX - margen - foto_w - 10;
  }

  //Si tampoco cabe a la izquierda, debajo del cursor
  if(x < 0){
    x = (width-cuadro_w)/2; //centrado en el canvas
    y = mouseY + margen;
  
    //Si tampoco cabe debajo, encima
    if(y + cuadro_h > height){
      y = mouseY - margen - cuadro_h;
    }
  }else{
    //Evito que salga por debajo del canvas
    if(y + cuadro_h > height){
      y = height - cuadro_h;
    }
  }

  

  //3.2. Cuadrado de fondo blanco informativo:
  push(); 
  stroke(0.7);//reborde gris
  fill(1); //relleno blanco
  rect(x, y, foto_w+10, foto_h+50, 4); //redondeado r=8px


  //3.3. Nombre del color al que pertenece y su porcentaje relativo (dentro el animal)
  //Nombre y porcentaje del color
  fill(0);
  textAlign(RIGHT, CENTER);
  textStyle(NORMAL); //volvemos a nomral (no cursiva)
  textSize(12);
  let etiqueta_color = fragmento.color_name 
    + " (" 
    + fragmento.percentage.toFixed(1) //% redondeo a 1 decimal
    + "%)"; 
  text(etiqueta_color,
       x+foto_w, 
       y+20); //15 px desde la izquierda

  //3.4. Rectangulo con el color del fragmento (seleccionado)
  //posición x en base a lo que ocupa la etiqueta color y 18px a su izq
  let color_x = x+foto_w-textWidth(etiqueta_color)-24; 
  fill(color(fragmento.rgb));
  rect(color_x, y+9, //posición y con margen de arriba 9px
       18, 17, //cuadrado 20x20
       3 //redondeo r=3px
      ); 
  
  //3.3. Dibujar nombre del animal
  fill(0); //texto negro
  textSize(16); 
  textAlign(LEFT, CENTER);
  textStyle(ITALIC); //cursiva
  //representar nombre
  text(nombre_animal, x+10, y+20); //dibujar nombre animal

  
  //3.5. dibujar imagen en la posición indicada
  // https://p5js.org/reference/p5/loadImage/
  image(img, 
       x, y+38, //posición x cuadro, y bajada 30px
       foto_w, foto_h //dimensiones de la foto (de momento uso las originales de la foto)
       );
  pop();
}






/////////
//fn MOUSE MOVED
/////////
//Esta función trackea la posición del mouse y,en caso de que se situe en una posición,
//llama a la función que hace una acción:
// - Si nos colocamos encima las barras de % --> llama masking_color() para resaltarlo
// - Si nos colocamos encima de un color --> llama animal_info() para representarlo
//
// https://p5js.org/reference/p5/mouseMoved/
// Importante: Solo llamo la función cuando detecto un cambio de región,
// sino esta función esta constantemente actualizando y satura.
// https://developer.mozilla.org/en-US/docs/Web/API/Element/mousemove_event

function mouseMoved(){

  //PARTE 1. DETECCIÓN MOUSE ENCIMA DE LA LEYENDA

  //variable de detección de color(inicial no hay deteccion de color)
  let color_detectado = null;

  //Cada instante comprobamos donde esta el cursor (mouseX, mouseY)
  // nos se encuentre en ninguna de las coordenadas de la leyenda 
  // (que se encuentran como diccionarios dentro "coordenadas_color")
  for (let celda_color of coordenadas_color){
    //si la posición del mouse (mouseX, mouseY) esta dentro las coordenadas_color:
    if( mouseX >= celda_color.x && 
        mouseX < celda_color.x + celda_color.w && 
        mouseY >= celda_color.y &&
        mouseY < celda_color.y + celda_color.h){
      //si se cumple todo esto, asignamos a color_detectado el color de la celda recorrida
      color_detectado = celda_color.color_name;
      //como ya lo hemos encontrado, salgo de la itearción
      break;
    }
  }


  //PARTE 2. DETECCIÓN MOUSE ENCIMA DE LOS GRUPOS/BLOQUES (FRAGMENTOS)
  //ampliamos esta función para este segundo purpose.
  // El planteamiento es el mismo que en la parte 1:
  // para cada fragmetno miro si estamos dentro de sus coordenadas
  // Para evitar recorrer todos los fragmentos, solo miro primero en que grupo estamos
  // y luego en que fragmento, así es mas eficiente
  // (ya que solo recorremos fragmentos del grupo en que nos encontramos)

  //instancio
  let fragmento_detectado = null;
  for(let grupo of coordenadas_grupos){
    
    //compruebo si el cursor esta dentro del grupo
    if(mouseX >= grupo.x &&
       mouseX < grupo.x + grupo.w &&
       mouseY >= grupo.y &&
       mouseY < grupo.y + grupo.h){
      
      //solo recorro los fragmentos del grupo detectado
      for(let fragmento of grupo.fragmentos){
  
        if(mouseX >= fragmento.x &&
           mouseX < fragmento.x + fragmento.w &&
           mouseY >= fragmento.y &&
           mouseY < fragmento.y + fragmento.h){

          //cuando lo encuentro, le asigno el nombre del fragmento actual a la variable
          //"fragmento_detectaro" y dejo de buscar (break)
          fragmento_detectado = fragmento;
          break;
        }
      }
      //en caso que no encuentre el mouse en ningun grupo de color, dejo de buscar
      break;
    }
  }

  //PARTE 3. COMÚN
  //Para optimizar, la compartimos, y solo si hay un cambio de estado
  //(discrepancia entre variable "actual" y variable "detectada")
  // esto triggers una llamada a la función que representa
  if(color_detectado != color_activo || fragmento_detectado !== fragmento_activo){

    
    //3.1. actualizo variable activo con el nuevo detectado
    //lo hago en ambas, sea cual sea la que ha cambiado
    color_activo = color_detectado;
    fragmento_activo = fragmento_detectado;
    
    //3.2. recupero la imagen obtenida con get() en actualizar_visu()
    //para no recalcularla. optimo.
    //Esto lo hacemos para que no solapen y usando imagenes para no tener que recalcular todo
    //Hemos de recuperar la imagen base para luego aplicar la mascara y que no se acumulen
    //(no lo ponia y se solapaban...)
    image(imagen_base, 0, 0); //imagen con posición en x=0 y y=0

    //3.3. En caso que haya cambiado y estamos en una zona que triggers
    // (querra decir que no tneemos null en la variable)
    // desencadena llamar a la función para representar mask (color) o animal_info (fragmento)
    if(color_activo !== null){
      masking_color(color_activo); //cambio mask del color donde nos situamos en la leyenda
    }else if(fragmento_activo !== null){
      animal_info(fragmento_activo); //cambio animal info a la nueva
    }
  }
}









/////////
// SETUP
/////////

// Uso async function siguiendo el ejemplo de la documentación de loadTable para que no de problemas de 
// usar la tabla antes de haberla cargado
// https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function

async function setup() {
  //creas un fondo
  // uso windowWidth y windowHeight, para que se adapte a cada tamaño de pantalla
  createCanvas(windowWidth, windowHeight);
  //le das color gris
  background(248)

  // Cargar CSV con loadTable siguiendo ejemplo
  // https://p5js.org/reference/p5/loadTable/
  df = await loadTable('https://raw.githubusercontent.com/YAGORAYMOND/Animal-Chromatics/main/animal_features_wt_color_names.csv', ',', 'header');

  //Esto es para la función BAR pero son parametros generales que los pongo aqui.
  colorMode(RGB,1) //Modo de color RGB en % de 0 a 1 y no de 0 a 255 
  noStroke(); //evita lineas negras borde de los cuadrados

  //Llamo a las 2 funciones principales que llaman a las otras, para que se genere la visualización
  actualizar_visu();
  controles_visu();
  
  ////////
  //TESTS: 
  ////////
  //usado en el desarollo y check de las funciones, no lo borro por si hay que retestear algo.
  
  //TEST funcion distribution:
  // let test = distribution(df, [0, 1, 2]);
  // print(test);
  // print(test.length);
  // print(test[0]);
  
  //TEST funcion ordenar coloers
  // let ordered_test = order_colors(test);print(ordered_test);
  // print(ordered_test.length);
  // for(let fragment of ordered_test){print(fragment.luminosidad)} //ordenado de grupo en grupo.

  // TEST draw_group (representar grupo de colores)
  // draw_group(
  //   ordered_test,
  //   100, 50, // x, y
  //   400, 200, // w, h
  //   10 // n_cols
  // );

  // // TEST REAL draw_group
  // let groups = subset_discrete(df, "habitat_regions");
  // let colors = distribution(df, groups["tropical"]);
  // let ordered_colors = order_colors(colors);
  // let coordenadas = draw_group(
  //   ordered_colors,
  //   50, 50,    // x, y
  //   600, 300,  // w, h
  //   30         // n_cols
  // );

  // //TEST distribute_discrete(), ya llama las fn() anteriores
  // distribute_blocks_discrete(df, "habitat_regions");

  // //TEST subset_continuous:
  // let test = subset_continuous(df, "mass_average_g");
  // print(test.length);
  // print(test[0]);
  // print(test[10]);

  // TEST distribute_blocks_continuous
  // var continuas a testear: "mass_average_g",  "length_average_mm",  "elevation_depth_avg_m"
  // distribute_blocks_continuous(df, "elevation_depth_avg_m");

  // //TEST dibujar titulo y creditos
  // dibujar_titulo_creditos()

  // //TEST selector
  // controles_visu()

  // //TEST masking_color()
  // masking_color("brown")

  // TEST animal_info(nombre_animal)
  // animal_info("Abaeis_nicippe_6")
  
  // TEST animal_info(fragmento)
  // let fragmento_test = coordenadas_grupos[0].fragmentos[0];
  // animal_info(fragmento_test);
}







//TO DO:
// [x] Resoldre colors
// [x] variables continues
// [x] posar titol i credits (fuente)
// [x] interaccións1: selecció arees de %
// [x] interaccions2: seleccio cuadrat q aparegui la foto de l'animal, nom i color
// [x] botons1: selector animals
// [x] botons2: selector categories a representar
// [x] implementar function windowResized() amb temps d'espera pq no carregui a cada canvi i peti
// [x] adaptar a distribucions de pantalles mobils
// [x] optimitzar rendiment si es pot (es pot seguir optimitzant! pero amb lo de crear imatges i fer get ja he guanyat molt...) Ho dono per bo
// [x] adaptar a web
// [x] check de que tot funcioni
// 



//buttons: 
// https://p5js.org/reference/p5/loop/
// https://editor.p5js.org/svaleria/sketches/MFU3sV7gC
// 





