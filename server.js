//CST3144CW- Rameen Asim M01038254
// importing the required packages
const express= require('express');
const {MongoClient}= require('mongodb');
require('dotenv').config();

// express applciation
const app= express();
// allows the server to read JSON data
app.use(express.json());

//logger middleware
app.use((request, response, next) => {
    console.log(request.method + " request received at " + request.url);
    next();
});

//the connection string is retrieved from .env
const uri= process.env.MONGODB_URI;

//MongoDB client
const client= new MongoClient(uri);

//defining database variable
let db;

async function connectToDatabase() {
    try {
        await client.connect();
        console.log("Connected to MongoDB!");

        db= client.db("OffSyallabus");

        app.listen(3000, () => {
            console.log("Server is running on port 3000");
        });
    } catch (error) {
        console.log("Error connecting to MongoDB", error);
    }
}

connectToDatabase();