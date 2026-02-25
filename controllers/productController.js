import Product from "../models/Product.js";
import cloudinary from "../utils/cloudinary.js";

// export const createProduct = async (req, res) => {
//     try {
//       let imageUrl = req.body.image;

//       if (req.file) {
//       const result = await cloudinary.uploader.upload(req.file.path);
//       imageUrl = result.secure_url;
//     }

//       const product = await Product.create({
//         ...req.body,
//         image: imageUrl
//       });
//       res.status(201).json(product);
//     } catch (err) {
//       res.status(500).json({ message: err.message });
//     }
// };

export const createProduct = async (req, res) => {
  try {
    console.log("Request file:", req.file);
    console.log("Request body:", req.body);

    let imageUrl = "";

    if (req.file) {
      try {
        const result = await cloudinary.uploadFromBuffer(req.file.buffer);
        imageUrl = result.secure_url;
        console.log("Image uploaded to:", imageUrl);
      } catch (uploadError) {
        console.error("Cloudinary upload error:", uploadError);
        return res.status(500).json({ 
          message: "Image upload failed: " + uploadError.message 
        });
      }
    }

    const product = await Product.create({
      name: req.body.name,
      description: req.body.description,
      price: parseFloat(req.body.price),
      category: req.body.category,
      stock: parseInt(req.body.stock),
      image: imageUrl
    });

    res.status(201).json(product);
  } catch (err) {
    console.error("Create product error:", err);
    res.status(500).json({ message: err.message });
  }
};

export const getProducts = async (req, res) => {
  try {
    const products = await Product.find({});
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const updateProduct = async (req, res) => {
    try {
      const product = await Product.findById(req.params.id);
      if (!product) return res.status(404).json({ message: "Product not found" });
  
      // if (req.file) {
      //   const result = await cloudinary.uploader.upload(req.file.path);
      //   req.body.image = result.secure_url;
      // }

      if (req.file) {
        try {
          const result = await cloudinary.uploadFromBuffer(req.file.buffer);
          req.body.image = result.secure_url;
          console.log("Image uploaded to:", req.body.image);
        } catch (uploadError) {
          console.error("Cloudinary upload error:", uploadError);
          return res.status(500).json({ 
            message: "Image upload failed: " + uploadError.message 
          });
        }
      }
  
      const updated = await Product.findByIdAndUpdate(req.params.id, req.body, {
        new: true
      });
      res.json(updated);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
};
  
  export const deleteProduct = async (req, res) => {
    try {
      const product = await Product.findByIdAndDelete(req.params.id);
      if (!product) return res.status(404).json({ message: "Product not found" });
      res.json({ message: "Product deleted" });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
};