const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/Users');
const { authenticateJWT, JWT_SECRET } = require('../auth/auth');
const router = express.Router();

function generateJWTToken(user){
    return jwt.sign({id: user._id, employeeId: user.employeeId, role: user.role}, JWT_SECRET, {expiresIn: '7d'});
}

router.post("/register", async (req, res) => {
    try{
        const { name, email, password, role, department} = req.body;

        const existing = await User.findOne({email});
        if(existing){
            return res.status(400).json({message: "User already exists"});
        }

        const user = new User({
            name,
            email,
            password,
            department,
            role
        });

        const savedUser = await user.save();
        const token = generateJWTToken(savedUser);
        res.status(201).json({
            token, 
            user: {
                id: savedUser._id,
                employeeId: savedUser.employeeId,
                name: savedUser.name, 
                email: savedUser.email, 
                role: savedUser.role, 
                department: savedUser.department
            }
        });
    }catch(err){
        console.error(err);
        res.status(500).json({message: "Server error"});
    }
});

router.post("/login", async (req, res) => {
    try{
        const { email, password } = req.body;
        const user = await User.findOne({email});
        if(!user){
            return res.status(400).json({message: "Invalid email or password"});
        }

        const isMatch = await user.comparePassword(password);
        if(!isMatch){
            return res.status(400).json({message: "Invalid email or password"});
        }

        const token = generateJWTToken(user);
        res.json({
            token, 
            user: {
                id: user._id,
                employeeId: user.employeeId,
                name: user.name,
                email: user.email,
                role: user.role,
                department: user.department
            }
        });
    }catch(err){
        res.status(500).json({message: "Server error"})
    }
});

router.get("/me", authenticateJWT, async (req, res) => {
    res.json({
        id: req.user._id,
        employeeId: req.user.employeeId,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        department: req.user.department
    });
});

module.exports = router;