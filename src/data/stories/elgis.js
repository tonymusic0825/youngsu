// Case study for ELGIS (DECO3801 capstone with GridQube). Team project:
// "My part" is based on my commits; the system description covers the whole
// team's work. Model facts come from api/model.py, api/app.py and the saved
// weights in api/pred_model/. Rewrite anything in your own voice.

export const elgis = {
  title: 'ELGIS: Power Load Forecasting',
  kicker: 'capstone · team project',
  tagline:
    "An interactive map for planning Queensland's electricity network. Explore load, population, EVs and solar by area, and forecast how demand could change under different scenarios.",

  meta: [
    { label: 'Context', value: 'DECO3801 capstone, UQ · with GridQube' },
    { label: 'Team & role', value: 'Team of 6 · ML lead, front-end & back-end' },
    { label: 'Stack', value: 'React (Next.js), Leaflet, Flask, PyTorch, PostGIS, Docker' },
  ],

  hero: {
    type: 'forecaster',
    weights: 'models/elgis-load-mlp.f16',
    scalers: 'models/elgis-scalers.json',
    // A typical zone: the average of the training data
    base: { population: 10994, evChargers: 0, solarKw: 13194, income: 1872 },
    caption:
      "The project's real forecasting model, running in your browser. Each scenario changes a typical zone and picks a month; the chart shows the forecast load for every hour of the day.",
  },

  stats: [
    { value: '12', label: 'weeks' },
    { value: '6', label: 'people in the team' },
    { value: '8', label: 'public datasets combined' },
    { value: '24', label: 'hourly forecasts per scenario' },
  ],

  sections: [
    {
      id: 'brief',
      title: 'The brief',
      blocks: [
        {
          type: 'p',
          text: 'Electricity networks are changing fast as rooftop solar, EVs and population growth reshape when and where power is used. Together with **GridQube**, our team of six built **ELGIS**, a web app that helps plan the distribution network by putting load data on a map next to the things that drive it, and by forecasting how load could change under different scenarios.',
        },
        {
          type: 'p',
          text: 'It had to work for people without a technical background, so everything happens on the map: pick an area, turn data layers on and off, and compare scenarios with sliders.',
        },
        {
          type: 'image',
          src: 'images/elgis/app.webp',
          alt: 'The ELGIS app: a map of Brisbane suburbs shaded by power load, with substations marked and a sidebar of layers and time controls',
          caption: 'The finished app: SA2 areas shaded by power load, zone substations as dots, and the sidebar for layers, forecasts and the time window.',
        },
      ],
    },
    {
      id: 'system',
      title: 'How it fits together',
      blocks: [
        {
          type: 'p',
          text: 'The system runs as three containers started together with **Docker Compose**, so every team member had the same environment from a single command.',
        },
        {
          type: 'table',
          head: ['Layer', 'Built with', 'What it does'],
          rows: [
            ['Database', 'PostgreSQL + PostGIS', 'Stores the cleaned datasets with their geography'],
            ['API', 'Flask + PyTorch', 'Serves map data and runs the forecasting model'],
            ['Web app', 'React (Next.js), Leaflet, MUI, Nivo', 'The interactive map, panels and charts'],
          ],
        },
        {
          type: 'p',
          text: "The data comes from eight public sources, including Energex and Ergon zone-substation load (every 30 minutes), Queensland Government EV-charger and solar data, ABS income figures and substation locations. A pipeline cleans it all into PostGIS, and a pre-built database snapshot lets the whole stack start almost instantly instead of rebuilding the data, which takes 15–20 minutes.",
        },
      ],
    },
    {
      id: 'role',
      title: 'My part',
      blocks: [
        {
          type: 'p',
          text: 'I led the machine learning work and built features across the front end and back end:',
        },
        {
          type: 'list',
          items: [
            '**The forecasting model.** I built the PyTorch model that predicts an area\'s daily load profile, and integrated it into the Flask API, including a CPU-only PyTorch install in the API\'s Docker image.',
            '**The scenario tools.** The demand-forecast menu with a month option, three independent scenarios that can be saved and compared, and statistics for each prediction.',
            '**The map.** Zone-substation and feeder markers, SA2 area boundaries and a population choropleth on the Leaflet map.',
            '**Area panels.** Clickable zones that open Material UI panels with Nivo charts for population, EV and solar statistics.',
          ],
        },
      ],
    },
    {
      id: 'model',
      title: 'The forecasting model',
      blocks: [
        {
          type: 'p',
          text: 'The team first explored a classical time-series model (SARIMAX). For the app, I used a neural network that answers "what if" questions directly: given an area\'s characteristics and a month, it predicts the **whole daily load profile**, 24 hourly values at once.',
        },
        {
          type: 'table',
          head: ['Part', 'Design'],
          rows: [
            ['Inputs (6)', 'Month (as sine and cosine), population, EV chargers, rooftop solar (kW), mean income'],
            ['Network', 'MLP: 6 → 750 → 500 → 24, ReLU, dropout 0.3'],
            ['Output', 'Average load (MW) for each hour of the day'],
            ['Scaling', 'Inputs and outputs standardised'],
            ['Parameters', '≈393K'],
          ],
        },
        {
          type: 'p',
          text: 'The training data pairs each area\'s characteristics with its real load: half-hourly substation readings were rolled up into hourly load per area, then averaged for each hour of each month. Encoding the month as a sine and a cosine places December next to January, so the model sees the seasons as a cycle.',
        },
        {
          type: 'code',
          file: 'api/app.py',
          code: `month_sin = math.sin(2 * math.pi * month / 12)
month_cos = math.cos(2 * math.pi * month / 12)

X_input = np.array([[month_sin, month_cos, adj_population, adj_ev, adj_solar, base_income]])
X_scaled = scaler_X.transform(X_input)
with torch.no_grad():
    pred_t = model(torch.tensor(X_scaled, dtype=torch.float32))
    y_pred = scaler_y.inverse_transform(pred_t.numpy())[0].tolist()   # 24 hourly MW values`,
        },
      ],
    },
    {
      id: 'scenarios',
      title: 'Comparing scenarios',
      blocks: [
        {
          type: 'p',
          text: 'In the app, a planner clicks an area and sets up to three scenarios, each with its own population growth, extra EVs, extra solar and month. A single API request runs the model for all three and returns their 24-hour forecasts, which are drawn on one chart so the differences are easy to see. The demo at the top of this page does the same thing in your browser.',
        },
      ],
    },
    {
      // TODO: this is my reading of the model's behaviour. Keep it if you agree.
      id: 'limits',
      title: "What the model can't tell you",
      blocks: [
        {
          type: 'p',
          text: 'Building the demo for this page meant testing the model well outside normal use, and it shows the limits of what it learned:',
        },
        {
          type: 'list',
          items: [
            '**It learned correlations, not causes.** Adding rooftop solar slightly *raises* the forecast, because in the training data bigger areas have both more solar and more load. Solar should lower daytime demand.',
            '**It can\'t judge EV growth.** Most areas in the data have no public EV chargers (an average of 0.05 each), so a few extra chargers push the model far outside anything it saw, and its forecasts swing wildly. The demo limits that slider for this reason.',
            '**Static features limit "what if" answers.** Each area\'s solar, EV and income figures are fixed in the data, so the model can only compare areas with each other, not learn what happens when one area changes.',
          ],
        },
        {
          type: 'p',
          text: 'A better approach would learn from how each area\'s load changes over time, or adjust a baseline forecast with physical profiles, for example subtracting expected solar generation during the day.',
        },
      ],
    },
    {
      id: 'outcome',
      title: 'Outcome',
      blocks: [
        {
          type: 'p',
          text: 'We demonstrated the system to GridQube\'s technical and non-technical stakeholders and handed over the interactive prototype, along with a production Docker setup showing it can be deployed on a server.',
        },
      ],
    },
  ],
}
