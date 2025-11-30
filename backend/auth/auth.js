const jwt = require('jsonwebtoken');
const Users = require('../models/Users');

const JWT_SECRET = "tap_academy";

async function authenticateJWT(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({message: "No token found"});
    }
    const token = authHeader.split(' ')[1];

    try{
        const decoded = jwt.verify(token, JWT_SECRET);
        const user = await Users.findById(decoded.id).select('-password');
        if(!user){
            return res.status(401).json({message: "User not found"});
        }
        req.user = user;
        next();
    }catch(err){
        return res.status(401).json({message: "Wrong token"});
    }
}

function requireRole(role) {
    return function (req, res, next) {
        if(!req.user || req.user.role !== role){
            return res.status(403).json({message: "Access denied"});
        }
        next();
    };
}

module.exports = {
    authenticateJWT,
    requireRole,
    JWT_SECRET    
}