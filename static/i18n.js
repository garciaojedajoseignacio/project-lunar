/* Lightweight EN/ES internationalization module for arn_gemelo_medula BETA UI.
   Default language: English ('en'). Persists user choice in localStorage. */
(function () {
  "use strict";

  const STORAGE_KEY = "arn_gemelo_lang";

  const DICT = {
    en: {
      page_title: "arn_gemelo_medula · BETA Interface (2D + lazy 3D + 6 modules)",
      banner_badge: "BETA PROGRAM",
      banner_html:
        "<strong>Simulation with real proxy data (LUNAR: Inspiration4 OSD-569/OSD-575 + NHANES 2021–2023; NOT the AVATAR bone-marrow chip).</strong> " +
        "NOT an Artemis II prediction and NOT a calibrated digital twin. Cohort N = 4 astronauts; possible overfitting after coupling 6 modules.",
      brand_tag: "BETA · 3 layers + 6 modules",
      subtitle: "Multi-mission radiobiological simulator coupled via NF-kB · 5 2D curves + on-demand 3D View + 17/17 contrast",
      btn_3d_on: "Enable 3D View (Space + Genome)",
      btn_3d_off: "Lightweight 2D Mode (disable 3D)",
      btn_3d_loading: "Loading 3D modules...",
      btn_3d_close: "Return to Lightweight 2D Mode",
      mission_label: "Mission profile",
      m_i4_title: "Inspiration4 · LEO 71 h",
      m_i4_sub: "LUNAR proxy validation (N=4)",
      m_a2_title: "Artemis II · Deep space 213 h",
      m_a2_sub: "Exploratory · no observed data",
      params_summary: "Parameter scenario (on-demand simulation · no live recalculation)",
      params_intro: "Adjust sliders or numeric inputs and click <strong>Simulate scenario</strong>. Moving controls never triggers automatic recalculation to keep performance lightweight.",
      params_base_badge: "Verified baseline",
      params_dirty_badge: "Pending changes — click Simulate",
      params_custom_badge: "Hypothetical scenario active",
      p_phi: "Solar modulation Phi (MV)",
      p_scale: "Flux / dose scale (x)",
      p_alpha: "Complex DSB fraction alpha",
      p_mug: "Microgravity factor mu_g",
      p_g0: "Quiescent fraction G0/G1",
      p_shield: "Shielding factor (x)",
      btn_sim: "▶ Simulate scenario",
      btn_reset: "↺ Reset baseline",
      sim_running: "Running 3-layer + 6-module simulation in subprocess...",
      sim_done: "Simulation completed (hypothetical scenario, NOT an Artemis II prediction).",
      sim_static_base: "Static public mode (GitHub Pages): verified baseline profiles.",
      sim_static_warn: "Static public mode (GitHub Pages): live slider recalculation requires the local/VPN Python server.",
      v3d_title: "Interactive 3D View (Space + Genome)",
      v3d_sub: "Loaded on demand (lazy-load). Switch back to Lightweight 2D Mode to release WebGL.",
      v3d_space_i4: "Space 3D · Inspiration4 LEO (~585 km, i=51.6°, SAA zone in red)",
      v3d_space_a2: "Space 3D · Artemis II cislunar (Earth · shield · Moon)",
      v3d_play: "▶ Play",
      v3d_pause: "⏸ Pause",
      v3d_col_dose: "Color: Dose rate",
      v3d_col_trans: "Color: Geomag. transm.",
      v3d_cam_earth: "Earth",
      v3d_cam_moon: "Moon",
      v3d_cam_all: "Full view",
      v3d_genome_title: "Genome 3D (100 genes · 50 SNPs · LINC03112)",
      v3d_search_ph: "Search gene (e.g. ATM, TP53)...",
      v3d_all_fams: "All families",
      v3d_labels: "Labels",
      v3d_spin: "Auto-spin",
      v3d_gene_hint: "Click a segment on the double helix to inspect its card (gene, function, associated SNPs, and LINC03112 reference).",
      v3d_snps_label: "Associated SNPs",
      v3d_snps_none: "None in the 50-SNP panel",
      v3d_linc_ref: "LINC03112 ref.",
      v3d_linc_note: "RNase L sites (not coupled to bone marrow).",
      sec1_title: "1. 2D Time Series (Layer 1 & Layer 2)",
      sec1_sub: "5 native Canvas 2D curves fed directly from the verified mission JSON/CSV outputs.",
      ch_dist_leo: "LEO orbital altitude (km) & geocentric radius",
      ch_dist_ds: "Earth distance & lunar altitude (km)",
      ch_dose_title: "Dose rate (mGy/h) & geomagnetic transmission / SAA",
      ch_solar_prefix: "Solar flux",
      ch_n_title: "DSB temporal kinetics: N_s(t), N_c(t) & N_total(t)",
      ch_a_title: "Cumulative damage ∫N_total dt & apoptosis A(t)",
      ch_x_time: "Flight time (h UTC)",
      ch_x_time_saa: "Flight time (h) · red bands = SAA passes",
      ch_x_solar: "Hours relative to mission start",
      ch_lbl_alt: "LEO altitude (km)",
      ch_lbl_rgeo: "Geocentric radius (km)",
      ch_lbl_edist: "Earth distance (km)",
      ch_lbl_lalt: "Lunar altitude (km)",
      ch_lbl_dr: "Dose rate (mGy/h)",
      ch_lbl_trans: "Geomag. transm.",
      ch_lbl_smax: "Daily max flux (pfu)",
      ch_lbl_smean: "Daily mean (pfu)",
      ch_lbl_spe: "NOAA S1 SPE threshold (10 pfu)",
      ch_lbl_ntot: "N_total (DSB/cell)",
      ch_lbl_cum: "Cumulative damage ∫N_total dt (DSB·h)",
      ch_lbl_apop: "Apoptosis A(t)",
      sec2_title: "2. Layer 2 Contributions (DSB/apoptosis + 6 modules + NF-kB node)",
      sec2_sub: "Representative magnitude of each pathway and nonlinear coupling at the NF-kB node for the selected profile.",
      mod_chart_title: "Relative magnitude by module",
      nfkb_title: "Nonlinear coupling at the NF-kB node",
      nfkb_desc: "Hill/saturation integration of ROS + dsRNA + ATM-NEMO with glucocorticoid receptor (GR) transrepression. Strictly non-additive.",
      nfkb_ros: "IKK ROS only",
      nfkb_dsrna: "IKK dsRNA only",
      nfkb_both: "IKK ROS + dsRNA (nonlinear)",
      nfkb_lin: "Hypothetical linear sum",
      nfkb_gr: "IKK with GR transrepression",
      nfkb_check: "Strictly nonlinear / GR attenuates",
      nfkb_out: "Output in this profile:",
      yes: "Yes",
      no: "No",
      sec3_title: "3. Contrast of the 17 Clinical Markers (Simulated vs. Observed)",
      sec3_sub_obs: "Contrast of the 3-layer + 6-module chain against the real C001–C004 mean (Inspiration4 OSD-569, R+1 vs pre-flight) and interindividual range.",
      sec3_sub_no_obs: "Forward-only exploratory Layer 3 output for Artemis II. No observed AVATAR bone-marrow chip data available.",
      filter_axis: "Axis:",
      axis_all: "All axes (17)",
      axis_nfkb: "NF-kB / acute phase",
      axis_gc: "Glucocorticoids",
      axis_eri: "Erythropoiesis",
      axis_hep: "Hepatorenal",
      sort_label: "Sort:",
      sort_def: "Canonical order (17)",
      sort_sim: "|Simulated| desc",
      sort_err: "Abs. error desc",
      no_obs_alert_html:
        "<strong>No observed data (AVATAR chip not available):</strong> " +
        "This view shows only the exploratory <em>forward-only</em> output of the BETA simulator for Artemis II. No calibration or clinical contrast exists for Artemis II.",
      leg_sim: "Simulated (%)",
      leg_obs: "Observed mean C001–C004 (%)",
      leg_range: "Interindividual range [min, max]",
      leg_sim_only: "Exploratory simulated (%) — no observed Artemis II data",
      th_marker: "Marker",
      th_axis: "Layer 2 Axis",
      th_sim: "Simulated (%)",
      th_obs: "Observed mean C001–C004 (%)",
      th_range: "Range C001–C004 (%)",
      th_sign: "Sign (of 4)",
      th_eabs: "Abs. err (pp)",
      th_erel: "Rel. err (%)",
      th_dir: "Direction",
      no_obs_cell: "No observed data",
      badge_na: "N/A — no observed",
      badge_match: "Match",
      badge_diff: "Differs",
      sec4_summary: "4. Secondary panel: 4 immune cytokines (OSD-575: IL-6, TNF-a, IP-10, IFN-g)",
      sec4_desc: "Layer 2 output (dsRNA sensors + NF-kB node + glucocorticoid Th1 modulation) contrasted against Inspiration4 Immune_EvePanel (OSD-575).",
      sec4_badge_obs: "4/4 direction (OSD-575)",
      sec4_badge_no_obs: "Exploratory · no observed",
      cyto_sim: "Simulated",
      cyto_obs: "Observed OSD-575",
      cyto_no_obs: "No observed",
      footer_left: "arn_gemelo_medula · BETA v2 · Lightweight 2D default + lazy 3D + subprocess simulation",
      footer_right_html: "Frozen files intact: <code>criterio_falsacion_previo.md</code> (v1) &amp; <code>src/arn_gemelo/cli.py</code>",
      doc_close: "Close",
      doc_loading: "Loading document...",
      pill_val_prefix: "Directional validation:",
      pill_val_suffix: "markers · 4/4 OSD-575 cytokines",
      pill_a2: "Exploratory forward-only · No observed data (AVATAR chip not available)",
      pill_custom: "HYPOTHETICAL SCENARIO",
      epi_head: "Profile epistemic status:",
      epi_i4_src: "Real clinical proxy LUNAR: Inspiration4 OSD-569 (C001–C004, R+1 vs pre-flight) + NHANES 2021–2023 + OSD-575 cytokines. NOT the AVATAR chip panel.",
      epi_a2_src: "No observed data (AVATAR chip not available). NO calibration was performed with Artemis II data.",
      epi_i4_warns: [
        "BETA program with directional validation on N=4 astronauts (Inspiration4), NOT a calibrated digital twin.",
        "Possible overfitting from coupling 6 modules on N=4 subjects; high interindividual variability.",
        "Reconstructed LEO trajectory (Kepler + J2; CelesTrak returned HTTP 404 post-reentry) and parameterized SAA protons (AE9/AP9).",
        "Does NOT constitute an Artemis II prediction.",
      ],
      epi_a2_warns: [
        "EXPLORATORY FORWARD-ONLY RUN: NOT a validated Artemis II prediction.",
        "No observed Emulate AVATAR chip or clinical data for Artemis II; the Observed column is intentionally empty.",
        "Biological parameters inherited from BETA state (directionally validated only against Inspiration4 LEO, N=4).",
        "Oulu monthly Phi 2026 not yet published; Layer 1 uses config_radiobiologia.json default.",
      ],
      kpi_dose: "Total dose (Layer 1)",
      kpi_break: "GCR / SAA / SPE breakdown",
      kpi_craft: "Spacecraft & shielding",
      kpi_phi: "Solar modulation (Phi)",
      kpi_mug: "Microgravity (mu_g)",
      kpi_prov: "Input provenance",
      kpi_saa_steps: "SAA steps",
      kpi_mug_range: "Exploratory range [0.70, 1.00]",
      kpi_phi_i4: "Oulu monthly real (Sep 2021)",
      kpi_phi_a2: "Default from config_radiobiologia.json (Oulu 2026 unpublished)",
      kpi_phi_custom: "Hypothetical scenario value",
    },
    es: {
      page_title: "arn_gemelo_medula · Interfaz BETA (2D + 3D lazy + 6 modulos)",
      banner_badge: "PROGRAMA BETA",
      banner_html:
        "<strong>Simulacion con datos proxy reales (LUNAR: Inspiration4 OSD-569/OSD-575 + NHANES 2021-2023; NO chip AVATAR).</strong> " +
        "NO es una prediccion de Artemis II ni un gemelo digital calibrado. Cohorte N = 4 astronautas; posible sobreajuste tras acoplar 6 modulos.",
      brand_tag: "BETA · 3 capas + 6 modulos",
      subtitle: "Simulador radiobiologico multi-mision acoplado por NF-kB · 5 curvas 2D + Vista 3D bajo demanda + contraste 17/17",
      btn_3d_on: "Activar Vista 3D (Espacio + Genoma)",
      btn_3d_off: "Modo ligero 2D (desactivar 3D)",
      btn_3d_loading: "Cargando modulos 3D...",
      btn_3d_close: "Volver a Modo ligero 2D",
      mission_label: "Perfil de mision",
      m_i4_title: "Inspiration4 · LEO 71 h",
      m_i4_sub: "Validacion proxy LUNAR (N=4)",
      m_a2_title: "Artemis II · Espacio profundo 213 h",
      m_a2_sub: "Exploratorio sin datos observados",
      params_summary: "Escenario de parametros (simulacion bajo demanda · sin recalculo en vivo)",
      params_intro: "Ajusta los sliders o numeros y luego presiona <strong>Simular escenario</strong>. Mover controles no dispara calculos automaticos para preservar el rendimiento.",
      params_base_badge: "Linea base verificada",
      params_dirty_badge: "Cambios pendientes — presiona Simular",
      params_custom_badge: "Escenario hipotetico activo",
      p_phi: "Modulacion solar Phi (MV)",
      p_scale: "Escala flujo / dosis (x)",
      p_alpha: "Fraccion DSB complejos alpha",
      p_mug: "Microgravedad mu_g",
      p_g0: "Fraccion quiescente G0/G1",
      p_shield: "Factor de blindaje (x)",
      btn_sim: "▶ Simular escenario",
      btn_reset: "↺ Restablecer linea base",
      sim_running: "Ejecutando simulacion 3 capas + 6 modulos en subproceso...",
      sim_done: "Simulacion completada (escenario hipotetico, NO prediccion de Artemis II).",
      sim_static_base: "Modo publico estatico (GitHub Pages): perfiles de linea base verificados.",
      sim_static_warn: "Modo publico estatico (GitHub Pages): el recalculo con sliders requiere el servidor Python local/VPN.",
      v3d_title: "Vista 3D interactiva (Espacio + Genoma)",
      v3d_sub: "Cargada bajo demanda (lazy-load). Cambia a Modo ligero 2D para liberar WebGL.",
      v3d_space_i4: "Espacio 3D · Inspiration4 LEO (~585 km, i=51.6°, zona SAA en rojo)",
      v3d_space_a2: "Espacio 3D · Artemis II cislunar (Tierra · escudo · Luna)",
      v3d_play: "▶ Play",
      v3d_pause: "⏸ Pausa",
      v3d_col_dose: "Color: Tasa dosis",
      v3d_col_trans: "Color: Transm. geomag.",
      v3d_cam_earth: "Tierra",
      v3d_cam_moon: "Luna",
      v3d_cam_all: "Completa",
      v3d_genome_title: "Genoma 3D (100 genes · 50 SNPs · LINC03112)",
      v3d_search_ph: "Buscar gen (ej. ATM, TP53)...",
      v3d_all_fams: "Todas las familias",
      v3d_labels: "Etiquetas",
      v3d_spin: "Giro",
      v3d_gene_hint: "Haz clic en un segmento de la doble helice para ver su ficha (gen, funcion, SNPs asociados y referencia LINC03112).",
      v3d_snps_label: "SNPs asociados",
      v3d_snps_none: "Ninguno en el panel de 50 SNPs",
      v3d_linc_ref: "Ref. LINC03112",
      v3d_linc_note: "sitios RNase L (no acoplado a medula).",
      sec1_title: "1. Series temporales 2D (Capa 1 y Capa 2)",
      sec1_sub: "5 curvas nativas en Canvas 2D alimentadas directamente con los JSON/CSV reales del perfil.",
      ch_dist_leo: "Altitud orbital LEO (km) y radio geocentrico",
      ch_dist_ds: "Distancia a la Tierra y altitud lunar (km)",
      ch_dose_title: "Tasa de dosis (mGy/h) y transmision geomagnetica / SAA",
      ch_solar_prefix: "Flujo solar",
      ch_n_title: "Cinetica temporal de DSB: N_s(t), N_c(t) y N_total(t)",
      ch_a_title: "Dano acumulado ∫N_total dt y apoptosis A(t)",
      ch_x_time: "Tiempo de vuelo (h UTC)",
      ch_x_time_saa: "Tiempo de vuelo (h) · franjas rojas = pasos SAA",
      ch_x_solar: "Horas relativas al inicio de mision",
      ch_lbl_alt: "Altitud LEO (km)",
      ch_lbl_rgeo: "Radio geocentrico (km)",
      ch_lbl_edist: "Distancia Tierra (km)",
      ch_lbl_lalt: "Altitud lunar (km)",
      ch_lbl_dr: "Tasa dosis (mGy/h)",
      ch_lbl_trans: "Transm. geomag.",
      ch_lbl_smax: "Flujo max diario (pfu)",
      ch_lbl_smean: "Media diaria (pfu)",
      ch_lbl_spe: "Umbral SPE NOAA S1 (10 pfu)",
      ch_lbl_ntot: "N_total (DSB/cel)",
      ch_lbl_cum: "Dano acumulado ∫N_total dt (DSB·h)",
      ch_lbl_apop: "Apoptosis A(t)",
      sec2_title: "2. Contribuciones de Capa 2 (DSB/apoptosis + 6 modulos + nodo NF-kB)",
      sec2_sub: "Magnitud representativa de cada via y acoplamiento no lineal en NF-kB para el perfil seleccionado.",
      mod_chart_title: "Magnitud relativa por modulo",
      nfkb_title: "Acoplamiento no lineal en nodo NF-kB",
      nfkb_desc: "Integracion Hill/saturacion de ROS + dsRNA + ATM-NEMO con transrepresion por receptor GR. Estrictamente no aditivo.",
      nfkb_ros: "IKK solo ROS",
      nfkb_dsrna: "IKK solo dsRNA",
      nfkb_both: "IKK ROS + dsRNA (no lineal)",
      nfkb_lin: "Suma lineal hipotetica",
      nfkb_gr: "IKK con transrepresion GR",
      nfkb_check: "No lineal / GR atenua",
      nfkb_out: "Salida en este perfil:",
      yes: "Si",
      no: "No",
      sec3_title: "3. Contraste de los 17 marcadores clinicos (Simulado vs. Observado)",
      sec3_sub_obs: "Contraste de la cadena 3 capas + 6 modulos contra la media real C001-C004 (Inspiration4 OSD-569, R+1 vs prevuelo) y rango interindividual.",
      sec3_sub_no_obs: "Salida exploratoria forward-only de Capa 3 para Artemis II. Sin datos observados del chip AVATAR.",
      filter_axis: "Eje:",
      axis_all: "Todos los ejes (17)",
      axis_nfkb: "NF-kB / fase aguda",
      axis_gc: "Glucocorticoides",
      axis_eri: "Eritropoyesis",
      axis_hep: "Hepatorrenal",
      sort_label: "Ordenar:",
      sort_def: "Orden canonico (17)",
      sort_sim: "|Simulado| desc",
      sort_err: "Error abs. desc",
      no_obs_alert_html:
        "<strong>Sin datos observados (chip AVATAR no disponible):</strong> " +
        "Esta vista muestra exclusivamente la salida <em>forward-only</em> exploratoria del simulador BETA para Artemis II. No existe calibracion ni contraste clinico para Artemis II.",
      leg_sim: "Simulado (%)",
      leg_obs: "Observado medio C001-C004 (%)",
      leg_range: "Rango interindividual [min, max]",
      leg_sim_only: "Simulado exploratorio (%) — sin datos observados de Artemis II",
      th_marker: "Marcador",
      th_axis: "Eje Capa 2",
      th_sim: "Simulado (%)",
      th_obs: "Observado medio C001-C004 (%)",
      th_range: "Rango C001-C004 (%)",
      th_sign: "Signo (de 4)",
      th_eabs: "Error abs. (pp)",
      th_erel: "Error rel. (%)",
      th_dir: "Direccion",
      no_obs_cell: "Sin datos observados",
      badge_na: "N/A — sin observados",
      badge_match: "Coincide",
      badge_diff: "Difiere",
      sec4_summary: "4. Panel secundario: 4 citocinas inmunologicas (OSD-575: IL-6, TNF-a, IP-10, IFN-g)",
      sec4_desc: "Salida de Capa 2 (sensores dsRNA + nodo NF-kB + modulacion Th1 por glucocorticoides) frente al panel Immune_EvePanel de Inspiration4 (OSD-575).",
      sec4_badge_obs: "4/4 direccion (OSD-575)",
      sec4_badge_no_obs: "Exploratorio · sin observados",
      cyto_sim: "Simulado",
      cyto_obs: "Observado OSD-575",
      cyto_no_obs: "Sin observados",
      footer_left: "arn_gemelo_medula · Programa BETA v2 · 2D ligero por defecto + 3D lazy-load + simulacion en subproceso",
      footer_right_html: "Archivos congelados intactos: <code>criterio_falsacion_previo.md</code> (v1) y <code>src/arn_gemelo/cli.py</code>",
      doc_close: "Cerrar",
      doc_loading: "Cargando documento...",
      pill_val_prefix: "Validacion direccional:",
      pill_val_suffix: "marcadores · 4/4 citocinas OSD-575",
      pill_a2: "Exploratorio forward-only · Sin datos observados (chip AVATAR no disponible)",
      pill_custom: "ESCENARIO HIPOTETICO",
      epi_head: "Estado epistemico del perfil:",
      epi_i4_src: "LUNAR proxy clinico real: Inspiration4 OSD-569 (C001-C004, R+1 vs prevuelo) + NHANES 2021-2023 + citocinas OSD-575. NO es el panel del chip AVATAR.",
      epi_a2_src: "Sin datos observados (chip AVATAR no disponible). NO se ejecuto calibracion con datos de Artemis II.",
      epi_i4_warns: [
        "Programa BETA con validacion de direccion sobre N=4 astronautas (Inspiration4), NO gemelo digital calibrado.",
        "Posible sobreajuste al acoplar 6 modulos sobre N=4 sujetos; alta variabilidad interindividual.",
        "Trayectoria LEO reconstruida (Kepler + J2; CelesTrak devolvio HTTP 404 tras reingreso) y protones SAA parametrizados (AE9/AP9).",
        "NO constituye una prediccion de Artemis II.",
      ],
      epi_a2_warns: [
        "CORRIDA EXPLORATORIA FORWARD-ONLY: NO es una prediccion validada de Artemis II.",
        "Sin datos observados del chip Emulate AVATAR ni clinicos de Artemis II; la columna Observado permanece vacia a proposito.",
        "Parametros biologicos heredados del estado BETA (validado solo en direccion contra Inspiration4 LEO, N=4).",
        "Oulu Phi mensual 2026 no publicado; Capa 1 usa valor default de config_radiobiologia.json.",
      ],
      kpi_dose: "Dosis total (Capa 1)",
      kpi_break: "Desglose GCR / SAA / SPE",
      kpi_craft: "Nave y blindaje",
      kpi_phi: "Modulacion solar (Phi)",
      kpi_mug: "Microgravedad (mu_g)",
      kpi_prov: "Procedencia de entradas",
      kpi_saa_steps: "pasos SAA",
      kpi_mug_range: "Rango exploratorio [0.70, 1.00]",
      kpi_phi_i4: "Oulu mensual real (sep 2021)",
      kpi_phi_a2: "Default de config_radiobiologia.json (Oulu 2026 no publicado)",
      kpi_phi_custom: "Valor hipotetico del escenario",
    },
  };

  // English translations for module metadata coming from JSON payloads
  const MOD_EN = {
    dsb_apoptosis: {
      short_name: "DSB / Apoptosis",
      category: "Radiobiological core",
      name: "DSB / NHEJ / Hill Apoptosis Core",
      bar_unit: "% thresh.",
      note: "At low mission doses (<5 mGy), the DSB/apoptosis core remains well below the Hill threshold (N_th=20 DSB).",
    },
    glucocorticoides: {
      short_name: "Glucocorticoids",
      category: "HPA axis (DSB-independent)",
      name: "Module 1 — Glucocorticoids & leukocyte redistribution",
      bar_unit: "%",
      note: "Drives lymphopenia, WBC drop, hyperglycemia, and GR-mediated NF-kB transrepression.",
    },
    ros_mitocondrial: {
      short_name: "Mitochondrial ROS",
      category: "Oxidative stress",
      name: "Module 2 — Mitochondrial ROS & 8-OHdG",
      bar_unit: "%",
      note: "Oxidative stress from microgravity + radiation; feeds NF-kB activation and hepatic stress.",
    },
    atm_atr_p53: {
      short_name: "ATM/ATR-p53",
      category: "DDR signaling",
      name: "Module 3 — ATM/ATR-p53 axis",
      bar_unit: "x1e-4",
      note: "Anchored to 1 Gy photons vs 56Fe (NSRL); marginal NF-kB contribution below 5 mGy.",
    },
    sensores_dsrna: {
      short_name: "dsRNA sensors",
      category: "Innate RNA immunity",
      name: "Module 4 — dsRNA sensors / IFN-I",
      bar_unit: "%",
      note: "Activates PKR, RIG-I/MDA5, IRF3, and RNase L; largest direct drive into the NF-kB node.",
    },
    nfkb_nodo_comun: {
      short_name: "NF-kB node",
      category: "Nonlinear integrator",
      name: "Common node — Nonlinear NF-kB coupling",
      bar_unit: "%",
      note: "Integrates ROS, dsRNA, and ATM-NEMO with Hill saturation and GR transrepression.",
    },
    eritropoyesis: {
      short_name: "Erythropoiesis",
      category: "Space hematology",
      name: "Module 5 — Erythropoiesis & plasma volume",
      bar_unit: "%",
      note: "Models plasma volume contraction, EPO suppression, and Hb/Hct/RBC dynamics.",
    },
    hepatorrenal: {
      short_name: "Hepatorenal",
      category: "Metabolism & bone",
      name: "Module 6 — Hepatorenal & bone remodeling",
      bar_unit: "%",
      note: "Models ALT/AST from oxidative stress, ALP from mechanical unloading, and creatinine via GFR.",
    },
  };

  const AXIS_EN = {
    "NF-kB / IL-6 (fase aguda)": "NF-kB / IL-6 (acute phase)",
    "NF-kB (fase aguda neg.)": "NF-kB (neg. acute phase)",
    "NF-kB / IgG-fase aguda": "NF-kB / IgG-acute phase",
    "Albumina + Globulina": "Albumin + Globulin",
    "Glucocorticoides / redistrib.": "Glucocorticoids / redistrib.",
    "Glucocorticoides / NF-kB": "Glucocorticoids / NF-kB",
    "Glucocorticoides (eje HPA)": "Glucocorticoids (HPA axis)",
    "NF-kB / IL-6 (trombopoyesis)": "NF-kB / IL-6 (thrombopoiesis)",
    "Eritropoyesis (PV / EPO)": "Erythropoiesis (PV / EPO)",
    "Eritropoyesis (hemoconcentr.)": "Erythropoiesis (hemoconcentr.)",
    "Hepatorrenal (estres hepat.)": "Hepatorenal (hepatic stress)",
    "Hepatorrenal (remodelado oseo)": "Hepatorenal (bone remodeling)",
    "Hepatorrenal (TFG / fluidos)": "Hepatorenal (GFR / fluids)",
  };

  let current = "en";
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "es" || saved === "en") current = saved;
  } catch (_) {}

  const listeners = [];

  function getLang() { return current; }

  function t(key) {
    return (DICT[current] && DICT[current][key] !== undefined)
      ? DICT[current][key]
      : (DICT.en[key] !== undefined ? DICT.en[key] : key);
  }

  function modInfo(m) {
    if (current === "en" && MOD_EN[m.id]) {
      return Object.assign({}, m, MOD_EN[m.id]);
    }
    return m;
  }

  function axisLabel(ax) {
    if (current === "en" && AXIS_EN[ax]) return AXIS_EN[ax];
    return ax;
  }

  function applyDom() {
    document.documentElement.lang = current;
    document.title = t("page_title");
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      el.innerHTML = t(el.dataset.i18nHtml);
    });
    document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
      el.setAttribute("placeholder", t(el.dataset.i18nPh));
    });
    document.querySelectorAll(".lang-btn").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.lang === current);
    });
  }

  function setLang(lang) {
    if (lang !== "en" && lang !== "es") return;
    current = lang;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (_) {}
    applyDom();
    listeners.forEach((fn) => { try { fn(current); } catch (_) {} });
  }

  function onChange(fn) { listeners.push(fn); }

  window.I18N = { getLang, setLang, t, modInfo, axisLabel, applyDom, onChange };
})();
