const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const express = require("express");
const app = express();
const cors = require("cors");
const dotenv = require("dotenv");
dotenv.config();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(cors());

var admin = require("firebase-admin");
const decoded = Buffer.from(process.env.FB_SERVICE_KEY, "base64").toString(
  "utf8"
);
const serviceAccount = JSON.parse(decoded);
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const verifyFirebaseToken = async (req, res, next) => {
  const token = req.headers.authorization;
  if (!token) {
    return res.status(401).send({ message: "Unauthorize access!" });
  }

  try {
    const userInfo = await admin.auth().verifyIdToken(token);
    req.userEmail = userInfo.email;
    next();
  } catch {
    return res.status(401).send({ message: "Unauthorize access!" });
  }
};

const uri = `${process.env.DB_URI}`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    // await client.connect();
    const foodsDB = client.db("foodsDB");
    const foodsCollection = foodsDB.collection("foodsCollection");
    const favoritesCollection = foodsDB.collection("favoritesCollection");

    // new review
    app.post("/newReview", async (req, res) => {
      try {
        const newReview = req.body;
        const result = await foodsCollection.insertOne(newReview);
        res.send(result);
      } catch (error) {
        console.log(error);
      }
    });

    // get the all review by searching
    app.get("/search", async (req, res) => {
      try {
        const { search } = req.query;
        const query = { foodName: { $regex: search, $options: "i" } };
        const cursor = foodsCollection.find(query).project({ reviewText: 0 });
        const result = await cursor.toArray();
        res.send(result);
      } catch (error) {
        console.log(error);
      }
    });

    // get the review by id
    app.get("/review/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const query = { _id: new ObjectId(id) };
        const result = await foodsCollection.findOne(query);
        res.send(result);
      } catch (error) {
        console.log(error);
      }
    });

    // get the top reviews by ratings
    app.get("/topReviews", async (req, res) => {
      try {
        const query = { ratings: -1 };
        const cursor = foodsCollection
          .find()
          .sort(query)
          .limit(6)
          .project({ reviewText: 0 });
        const result = await cursor.toArray();
        res.send(result);
      } catch (error) {
        console.log(error);
      }
    });

    // get my reviews by email
    app.get("/myReviews", verifyFirebaseToken, async (req, res) => {
      try {
        const email = req.query.email;
        if (email !== req.userEmail) {
          return res.status(403).send({ message: "Forbidden access!" });
        }
        const query = { providerEmail: email };
        const cursor = foodsCollection.find(query).project({ reviewText: 0 });
        const result = await cursor.toArray();
        res.send(result);
      } catch (error) {
        console.log(error);
      }
    });

    // get my favorites reviews by email
    app.get("/myFavorites", verifyFirebaseToken, async (req, res) => {
      try {
        const email = req.query.email;
        if (email !== req.userEmail) {
          return res.status(403).send({ message: "Forbidden access!" });
        }
        const query = { loggedEmail: email };
        const cursor = favoritesCollection.find(query);
        const result = await cursor.toArray();
        res.send(result);
      } catch (error) {
        console.log(error);
      }
    });

    // get one favorite reviews by email and id
    app.get("/myFavorite", verifyFirebaseToken, async (req, res) => {
      try {
        const { reviewId, loggedEmail } = req.query;
        if (loggedEmail !== req.userEmail) {
          return res.status(403).send({ message: "Forbidden access!" });
        }
        const query = { reviewId, loggedEmail };
        const result = await favoritesCollection.findOne(query);
        res.send(result);
      } catch (error) {
        console.log(error);
      }
    });

    // add my favorites review
    app.post("/newFavorite", async (req, res) => {
      try {
        const newFavorite = req.body;
        const result = await favoritesCollection.insertOne(newFavorite);
        res.send(result);
      } catch (error) {
        console.log(error);
      }
    });

    // delete favorite review by review id and logged email
    app.delete(
      "/deleteFavoriteDetails",
      verifyFirebaseToken,
      async (req, res) => {
        try {
          const { reviewId, loggedEmail } = req.query;
          if (loggedEmail !== req.userEmail) {
            return res.status(403).send({ message: "Forbidden access!" });
          }
          const query = { reviewId, loggedEmail };
          const result = await favoritesCollection.deleteOne(query);
          res.send(result);
        } catch (error) {
          console.log(error);
        }
      }
    );

    // delete favorite review by id
    app.delete("/deleteFavorite/:id", verifyFirebaseToken, async (req, res) => {
      try {
        const { email } = req.query;
        if (email !== req.userEmail) {
          return res.status(403).send({ message: "Forbidden access!" });
        }
        const id = req.params.id;
        const query = { _id: new ObjectId(id) };
        const result = await favoritesCollection.deleteOne(query);
        res.send(result);
      } catch (error) {
        console.log(error);
      }
    });

    // delete review by id
    app.delete("/deleteReview/:id", verifyFirebaseToken, async (req, res) => {
      try {
        const { email } = req.query;
        if (email !== req.userEmail) {
          return res.status(403).send({ message: "Forbidden access!" });
        }
        const id = req.params.id;
        const query = { _id: new ObjectId(id) };
        const result = await foodsCollection.deleteOne(query);
        res.send(result);
      } catch (error) {
        console.log(error);
      }
    });

    // update review by id
    app.patch("/editReview/:id", verifyFirebaseToken, async (req, res) => {
      try {
        const { email } = req.query;
        if (email !== req.userEmail) {
          return res.status(403).send({ message: "Forbidden access!" });
        }
        const editedReview = req.body;
        const id = req.params.id;
        const query = { _id: new ObjectId(id) };
        const result = await foodsCollection.updateOne(query, {
          $set: editedReview,
        });
        res.send(result);
      } catch (error) {
        console.log(error);
      }
    });
  } finally {
    // await client.close();
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Server running successful!");
});

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
