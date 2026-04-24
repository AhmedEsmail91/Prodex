const i18next = require("i18next");
const Backend = require("i18next-fs-backend");
const middleware = require("i18next-http-middleware");
const path = require("path");

i18next
  .use(Backend)
  .use(middleware.LanguageDetector)
  .init({
    fallbackLng: "en",
    preload: ["en", "ar"],

    ns: ["common", "errors", "validation","http-messages"], // json files to load
    defaultNS: "common",

    backend: {
      loadPath: path.join(__dirname, "./../locales/{{lng}}/{{ns}}.json"),
    },

    detection: {
      order: ["header"],
      lookupHeader: "accept-language",
    },
  });

module.exports = { i18next, middleware };