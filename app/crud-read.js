import { MongoClient, ObjectId } from "mongodb";
import pino from "pino";
import Config from "./config.js";

const logger = pino({
  transport: {
    target: "pino-pretty",
    options: {
      colorize: true,
    },
  },
});

const client = new MongoClient(Config.URI);

async function run() {
  try {
    await client.connect();
    logger.info(`Connection was successful!`);

    const db = client.db(Config.DB);
    const collection = db.collection(Config.PLANETS_COLLECTION);

    const queries = {
      all: {},
      hasRings: { hasRings: true },
      hasNoRingsAndMainAtmosphere: { hasRings: false, mainAtmosphere: "Ar" },
      orderFromSun: { orderFromSun: { $gt: 4 } },
      surfaceTemperatureCMean: { "surfaceTemperatureC.mean": { $lt: 15 } },
      mainAtmosphereIn: {
        mainAtmosphere: {
          $in: ["H2", "CH4"],
          $all: ["H2", "CH4"],
        },
      },
      mainAtmosphereOr: {
        $or: [
          { mainAtmosphere: "H2" },
          { mainAtmosphere: "CH4" },
          {
            mainAtmosphere: {
              $in: ["H2", "CH4"],
            },
          },
        ],
      },
      mainAndMinAtmosphere: {
        "surfaceTemperatureC.mean": { $lt: 15 },
        "surfaceTemperatureC.min": { $gt: -100 },
      },
      multipleOrder: {
        $and: [{ orderFromSun: { $gt: 2 } }, { orderFromSun: { $lt: 5 } }],
      },
      orOrder: {
        $or: [{ orderFromSun: { $gt: 7 } }, { orderFromSun: { $lt: 2 } }],
      },
    };

    for (const key in queries) {
      const query = queries[key];
      logger.info(`${key} query: ${JSON.stringify(query)}`);

      const countDocuments = await collection.countDocuments(query);

      logger.info(`Count documents: ${countDocuments}`);

      const cursor = collection.find(query);

      for await (const item of cursor) {
        logger.info(item);
      }
    }
  } finally {
    await client.close();
    logger.info(`Connection was closed!`);
  }
}

run().catch((err) => logger.error(err));
