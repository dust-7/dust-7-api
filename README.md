# dust-7-api

This is the API backend for [dust-7.github.io](https://dust-7.github.io/).

### Local setup
1. Clone repo with `git clone https://github.com/dust-7/dust-7-api.git`.
2. Install NPM packages with `npm i`.
3. Create `.env` file in the root folder with the following variables:
   - URL_TRAFFIC_IMAGES
   - DATAMALL_KEY
   - REDIS_URL

### Commonly used scripts
- `npm start` - starts a local instance accessible at http://localhost:3000/
- `npm test` - runs unit tests
- `npm run test:e2e` - runs end-to-end test
