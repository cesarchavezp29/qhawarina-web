/* The files offered on the data page. Each one is written by the nightly run; the CSV is a flat copy of the JSON
   (scripts/export_csv_downloads.py in the data repository). Names and descriptions are in Spanish. */
export interface DataFile { name: string; description: string; file: string; format: 'JSON' | 'CSV'; csvFile?: string; rows?: string }
export interface DataSection { id: string; title: string; title_en: string; description: string; files: DataFile[] }

export const DATA_SECTIONS: DataSection[] = [
  {
    "id": "economia",
    "title": "Economía",
    "description": "Crecimiento, empleo y mercados financieros. Se actualizan cada noche.",
    "files": [
      {
        "name": "Crecimiento de la economía (PBI)",
        "description": "Crecimiento trimestral oficial del INEI y la estimación de Qhawarina para el trimestre en curso, con el registro de aciertos.",
        "file": "gdp_nowcast.json",
        "format": "JSON",
        "rows": "Trimestral",
        "csvFile": "pbi_trimestral.csv"
      },
      {
        "name": "Empleo en Lima",
        "description": "Desempleo, empleo adecuado, subempleo e ingreso en Lima Metropolitana. INEI, vía Banco Central.",
        "file": "lima_employment.json",
        "format": "JSON",
        "rows": "Mensual",
        "csvFile": "empleo_lima.csv"
      },
      {
        "name": "Dólar, Banco Central, tasas y bolsa",
        "description": "Tipo de cambio, compras y ventas de dólares del Banco Central, tasa de referencia, bonos del Estado y Bolsa de Lima.",
        "file": "fx_interventions.json",
        "format": "JSON",
        "rows": "Diario y mensual desde 2020",
        "csvFile": "dolar_y_mercados_diario.csv"
      },
      {
        "name": "Panel nacional mensual",
        "description": "Todas las series nacionales que usa Qhawarina, en un solo archivo.",
        "file": "panel_national_monthly.csv",
        "format": "CSV",
        "rows": "Mensual"
      },
      {
        "name": "La economía de cada departamento",
        "description": "Crecimiento oficial por departamento (INEI) y cambio de electricidad, crédito y recaudación (BCRP).",
        "file": "department_activity.json",
        "format": "JSON",
        "rows": "Anual y mensual",
        "csvFile": "economia_departamentos.csv"
      },
      {
        "name": "Crecimiento por sector",
        "description": "Crecimiento trimestral de cada sector de la economía. INEI, vía Banco Central.",
        "file": "gdp_sectoral.json",
        "format": "JSON",
        "rows": "Trimestral"
      }
    ],
    "title_en": "Economy"
  },
  {
    "id": "precios",
    "title": "Precios e inflación",
    "description": "Precios recogidos todos los días y la inflación oficial.",
    "files": [
      {
        "name": "Inflación",
        "description": "Inflación mensual oficial del INEI y la estimación de Qhawarina para el mes en curso.",
        "file": "inflation_nowcast.json",
        "format": "JSON",
        "rows": "Mensual",
        "csvFile": "inflacion_mensual.csv"
      },
      {
        "name": "Inflación día a día",
        "description": "Cómo cambia la estimación de inflación del mes cada día, rubro por rubro.",
        "file": "cpi_daily_tracker.json",
        "format": "JSON",
        "rows": "Diario"
      },
      {
        "name": "Precios en supermercados",
        "description": "Índice diario de precios de Plaza Vea, Metro y Wong, total y por rubro.",
        "file": "daily_price_index.json",
        "format": "JSON",
        "rows": "Diario",
        "csvFile": "precios_supermercados_diario.csv"
      },
      {
        "name": "Precios en supermercados, por mes",
        "description": "El mismo índice, en promedios mensuales.",
        "file": "supermarket_monthly_prices.csv",
        "format": "CSV",
        "rows": "Mensual"
      },
      {
        "name": "Precios mayoristas, producto por producto",
        "description": "Precio por kilo de cada alimento en los mercados mayoristas de Lima. MIDAGRI.",
        "file": "midagri_products.json",
        "format": "JSON",
        "rows": "Diario desde 2024",
        "csvFile": "precios_mayoristas_productos.csv"
      },
      {
        "name": "Inflación en 26 ciudades",
        "description": "Inflación del mes y de doce meses en cada ciudad, del informe mensual de precios del INEI.",
        "file": "inflation_cities.json",
        "format": "JSON",
        "rows": "Mensual",
        "csvFile": "inflacion_ciudades.csv"
      },
      {
        "name": "Inflación por grupos",
        "description": "Alimentos, resto de la canasta y medidas de tendencia de la inflación de Lima.",
        "file": "inflation_categories.json",
        "format": "JSON",
        "rows": "Mensual"
      }
    ],
    "title_en": "Prices and inflation"
  },
  {
    "id": "sociedad",
    "title": "Sociedad",
    "description": "Pobreza, ingresos y condiciones de vida, calculados con las encuestas del INEI.",
    "files": [
      {
        "name": "Pobreza por trimestre",
        "description": "Pobreza medida en la ENAHO por trimestre desde 2004 y la estimación de Qhawarina para el año en curso.",
        "file": "poverty_quarterly.json",
        "format": "JSON",
        "rows": "Trimestral",
        "csvFile": "pobreza_trimestral.csv"
      },
      {
        "name": "Pobreza por mes",
        "description": "Pobreza medida en la ENAHO por mes desde 2010, suavizada, y la señal de los hogares ya entrevistados en el año en curso, con sus rangos.",
        "file": "poverty_monthly.json",
        "format": "JSON",
        "rows": "Mensual"
      },
      {
        "name": "Pobreza por departamento y año",
        "description": "Pobreza medida en la ENAHO en cada departamento, de 2004 al último año, con su margen de error.",
        "file": "poverty_departments.json",
        "format": "JSON",
        "rows": "Anual",
        "csvFile": "pobreza_departamentos.csv"
      },
      {
        "name": "Pobreza por departamento, estimación del año en curso",
        "description": "Nivel estimado por Qhawarina para cada departamento antes de la cifra del INEI, con su rango.",
        "file": "poverty_department_nowcast.json",
        "format": "JSON",
        "rows": "25 departamentos"
      },
      {
        "name": "Pobreza por distrito",
        "description": "Estimación de Qhawarina para los 1.891 distritos.",
        "file": "poverty_districts.csv",
        "format": "CSV",
        "rows": "1.891 distritos"
      },
      {
        "name": "Pobreza por distrito, estimación del año en curso",
        "description": "Nivel estimado por Qhawarina para cada distrito, con su rango. Cada código de distrito trae la estimación, el límite inferior y el superior.",
        "file": "poverty_district_nowcast.json",
        "format": "JSON",
        "rows": "1.891 distritos"
      },
      {
        "name": "Ingresos, desigualdad y gasto de los hogares",
        "description": "Ingreso por percentil, desigualdad, entradas y salidas de la pobreza y en qué gastan los hogares.",
        "file": "peru_households.json",
        "format": "JSON",
        "rows": "Anual"
      },
      {
        "name": "Perfil de cada departamento",
        "description": "Dieciséis indicadores de ingreso, empleo, educación, servicios y salud por departamento.",
        "file": "peru_departments.json",
        "format": "JSON",
        "rows": "25 departamentos"
      },
      {
        "name": "Salario mínimo: cuánto ganan los trabajadores",
        "description": "Asalariados que ganan menos del mínimo, salario típico y mínimo frente al salario típico, por departamento. ENAHO.",
        "file": "minimum_wage.json",
        "format": "JSON",
        "rows": "Anual",
        "csvFile": "salario_minimo_departamentos.csv"
      },
      {
        "name": "Salario mínimo, trimestre a trimestre",
        "description": "Proporción de asalariados bajo distintos montos en cada trimestre. EPEN.",
        "file": "minimum_wage_epen.json",
        "format": "JSON",
        "rows": "Trimestral",
        "csvFile": "salario_minimo_trimestral.csv"
      }
    ],
    "title_en": "Society"
  },
  {
    "id": "clima",
    "title": "Clima, salud y satélite",
    "description": "Temperatura del mar y dengue.",
    "files": [
      {
        "name": "Temperatura del mar frente al Perú",
        "description": "Cuánto más caliente o fría está el agua frente a lo normal, día por día. NOAA.",
        "file": "sst_anomaly_map.json",
        "format": "JSON",
        "rows": "Diario"
      },
      {
        "name": "Dengue por departamento",
        "description": "Casos de dengue por departamento en las últimas semanas. Ministerio de Salud.",
        "file": "dengue_map.json",
        "format": "JSON",
        "rows": "Semanal"
      },
      {
        "name": "Luces nocturnas por departamento",
        "description": "Luz nocturna medida por satélite en cada departamento, mes a mes desde 2012, con su promedio de doce meses. NASA.",
        "file": "ntl_departments.json",
        "format": "JSON",
        "rows": "Mensual"
      },
      {
        "name": "Lluvias por departamento",
        "description": "Lluvia de cada mes por departamento y lo normal para ese mes (promedio 1991-2020), desde 2015. CHIRPS versión 3.",
        "file": "rainfall_departments.json",
        "format": "JSON",
        "csvFile": "lluvias_departamentos.csv",
        "rows": "Mensual"
      }
    ],
    "title_en": "Climate, health and satellite"
  }
];
