//CST3144CW- Rameen Asim M01038254
// importing the required packages
const express= require('express');
const {MongoClient}= require('mongodb');
const path= require('path');
const fs = require('fs');
const cors= require('cors');
require('dotenv').config();

// express applciation
const app= express();

//to allow requests from the frontend and prevent Access-Control-Allow-Origin error
app.use(cors());

// allows the server to read JSON data
app.use(express.json());

//logger middleware
app.use((request, response, next) => {
    const date= new Date();
    const uaeTime= date.toLocaleString('en-US', {timeZone: 'Asia/Dubai'});
    console.log(uaeTime + " - " + request.method + " request received at " + request.url);
    next();
});

//static file middleware to serve lesson images
app.use(function(request, response, next) {
    //checks whether the request is for an image otherwsie it ignores
    if (!request.url.startsWith('/images/')) {
        next();
        return;
    }
    var filePath= path.join(__dirname, "static", request.url);
    // joins the current directory, static folder and requested url to create the file path
    //the built in fs.stat gets information about the file
    fs.stat(filePath, function(error, fileInfo){
        if (error) {
            console.log("Error retrieving file: ", error);
            next();
            return; // if an error occurs,  it moves to the next middleware
        }
        //checks whether requested url is an actual file
        if(fileInfo.isFile()) {
            response.sendFile(filePath); //if so it sends it to the browser
        } else {
            console.log("Requested file is not a file: ", filePath);
            next();
        } //if not it is handled by the next middleware
        });
        });

//GET route to retrieve all lessons
app.get('/lessons', async function(request, response){
    try{
        //find all lessons stored in the database
        const lessons= await db.collection('lessons').find({}).toArray();
        //sending as a json response
        response.send(lessons);
    } catch (error){
        console.log("Error retrieving lessons: ", error);
        response.status(500).send("Error Retrieving lessons");
    }
})

//get route for teachers information
app.get('/teachers', async function(request, response) {
    try{
        const teachers =await db.collection('teachers').find({}).toArray();
        response.send(teachers);

    } catch (error){
        console.log("Error retrieving teachers: ", error);
        response.status(500).send("Error retrieving teachers");
    }
});

//GET route to retrieve all the lessons taught by the selected teacher
app.get('/teachers/:teacherID/lessons', async function(request, response){
    try{
        //retrieve the teacherID from the request 
        const teacherID= parseInt(request.params.teacherID);
        //find the teacher in the database
        const teacher= await db.collection('teachers').findOne({teacherID: teacherID});

        if (!teacher) {
            response.status(404).send("Teacher not found");
            return;
        }
        const lessons=[];
        for (let i=0; i<teacher.lessons.length; i++){
            const lesson= await db.collection('lessons').findOne(
                {id: teacher.lessons[i]});
            if (lesson) {
                lessons.push(lesson);
            }
        }
        response.send(lessons);

    } catch (error) {
        console.log("Error retrieving lessons for teacher: ", error);
        response.status(500).send("Error retrieving lessons for teacher");
    }
});

//GET route for search functionality
app.get('/lessons/search/:searchItem', async function(request, response){
    try{
        const searchItem= request.params.searchItem;

        //retrieving all lessons from the database
        const lessons= await db.collection('lessons').find({}).toArray();
        
        //filter based on the search query
        const filtered= lessons.filter(function(lesson){
            return lesson.title.includes(searchItem) ||
                   lesson.description.includes(searchItem) ||
                   lesson.location.includes(searchItem) ||
                   lesson.instructor.includes(searchItem) ||
                   lesson.price.toString().includes(searchItem) ||
                   lesson.availableInventory.toString().includes(searchItem);
        });

        //send matching results as JSON response
        response.send(filtered);
    } catch (error) {
        console.log("Error searching lessons: ", error);
        response.status(500).send("Error searching lessons");
    }
});

//POST route for storing order information
app.post('/orders', async function(request, response) {
    try {
        //first we get the order details sent by the frontend
        const order= request.body;
        // console.log("Order received: ", order);

        //add to the orders collection
        const result= await db.collection('orders').insertOne(order);
        //success response
        response.status(201).json({ 
            message: 'Order added successfully',
            orderId: result.insertedId 
        });

    }catch (error){
        console.log('Error adding order: ', error);
        response.status(500).send('Error adding order');
    }
});

app.put('/lessons/:id', async function(request, response) {
    try{
        const lessonId= parseInt(request.params.id);
        const updatedLesson= request.body;
        
        const result= await db.collection('lessons').updateOne(
            {id: lessonId},
            {$set: updatedLesson}
        );
        if (result.matchedCount === 0) {
            response.status(404).send('Lesson not found');
        } else {
            response.json({message: 'Lesson updated successfully'});
        }
    } catch (error) {
        console.log('Error updating lesson: ', error);
        response.status(500).send('Error updating lesson');
    }
});

app.get('/enrolment/:lessonId', async function(request,response){
    try{
        const lessonId= parseInt(request.params.lessonId);

        const lesson= await db.collection('lessons').findOne({id: lessonId});
        if(!lesson){
            response.status(404).send('Lesson not found');
            return;
        } 
        const orders= await db.collection('orders').find({}).toArray();
        let enrolment=0;
        //loop through all orders
        
        for (let i=0; i<orders.length; i++){
            //prevents crash if one of the order documents does not have a lessons array
            if (orders[i].lessons) {
            //loop through the lessons in each order
            for (let j=0; j<orders[i].lessons.length; j++){
                //check whether the lesson id matches
                if (orders[i].lessons[j].lessonID === lessonId){
                    enrolment += orders[i].lessons[j].quantity;
                }
            }
            }
        }
        //sedn the total enrolment number
        response.json(enrolment);
    } catch (error){
        console.log('Error retrieving enrolment: ', error);
        response.status(500).send('Error retrieving enrolment');
    }
})

//error handling for files that can not be found
app.use(function(request, response) {
    response.status(404).send("File not Found!")
});

//the connection string is retrieved from .env
const uri= process.env.MONGODB_URI;

//MongoDB client
const client= new MongoClient(uri);

//defining database variable
let db;

async function connectToServer() {
    try {
        await client.connect();
        console.log("Connected to MongoDB!");

        db= client.db("OffSyllabus");

        const PORT= process.env.PORT;

        app.listen(PORT, function(){
            console.log("Server is running on port " + PORT);
        });
    } catch (error) {
        console.log("Error connecting to MongoDB", error);
    }
}

connectToServer();