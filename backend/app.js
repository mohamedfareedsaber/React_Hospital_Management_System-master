import express from "express";
import {config} from 'dotenv';
import cors from "cors";
import cookieParser from "cookie-parser";
import fileUpload from "express-fileupload";
import {dbConnection} from "./database/dbConnection.js";
import messageRouter from "./router/messageRouter.js";
import appointmentRouter from "./router/appointmentRouter.js";
import userRouter from "./router/userRouter.js";
import branchRouter from "./router/branchRouter.js";
import invoiceRouter from "./router/invoiceRouter.js";
import clinicRouter from "./router/clinicRouter.js"; // Add this import
import {errorMiddleware} from "./middlewares/errorMiddleware.js";

const app = express();
config({path: "./config/config.env"});

app.use(
    cors({
        origin: [process.env.FRONTEND_URL, process.env.DASHBOARD_URL],
        methods: ["GET", "POST", "PUT", "DELETE"],
        credentials: true,
    })
);

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({extended: true}));

app.use(
    fileUpload({
        useTempFiles: true,
        tempFileDir: "/tmp/",
    })
);

// Routes
app.use("/api/v1/user", userRouter);
app.use("/api/v1/message", messageRouter);
app.use("/api/v1/appointment", appointmentRouter);
app.use("/api/v1/branch", branchRouter);
app.use("/api/v1/invoice", invoiceRouter);
app.use("/api/v1/clinic", clinicRouter); // Add this line

// Health check route
app.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Server is running healthy!",
        timestamp: new Date().toISOString()
    });
});

// Test route for debugging
app.get("/api/v1/test", (req, res) => {
    res.status(200).json({
        success: true,
        message: "API is working!",
        endpoints: {
            users: "/api/v1/user",
            clinics: "/api/v1/clinic",
            branches: "/api/v1/branch",
            appointments: "/api/v1/appointment",
            invoices: "/api/v1/invoice",
            messages: "/api/v1/message"
        }
    });
});

dbConnection();

app.use(errorMiddleware);

export default app;