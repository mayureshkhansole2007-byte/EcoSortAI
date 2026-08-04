import numpy as np
from PIL import Image
import io
import base64

def preprocess_image_for_mobilenet(image_input, target_size=(224, 224)):
    """
    Standard preprocessing for MobileNetV2 models.
    
    Args:
        image_input: Can be a base64 string, file path, or bytes
        target_size: Tuple (height, width), default is (224, 224)
        
    Returns:
        A preprocessed numpy array ready for model.predict()
    """
    # 1. Handle different input types and Load Image
    if isinstance(image_input, str):
        if image_input.startswith('data:image'):
            # Handle base64 Data URL
            header, encoded = image_input.split(",", 1)
            image_bytes = base64.b64decode(encoded)
            img = Image.open(io.BytesIO(image_bytes))
        else:
            # Handle file path
            img = Image.open(image_input)
    elif isinstance(image_input, bytes):
        img = Image.open(io.BytesIO(image_input))
    else:
        raise ValueError("Unsupported input type. Please provide a path, base64 string, or bytes.")

    # 2. Convert to RGB (ensures 3 channels)
    img = img.convert('RGB')

    # 3. Resize to 224x224
    img = img.resize(target_size, Image.Resampling.LANCZOS)

    # 4. Convert to Array
    img_array = np.array(img).astype(np.float32)

    # 5. Normalize pixel values
    # Standard normalization for MobileNetV2 is typically scaling to [-1, 1] 
    # or [0, 1] depending on how you trained.
    # Below is the [0, 1] normalization requested.
    img_array = img_array / 255.0

    # 6. Expand Dimensions (Add batch dimension: (224, 224, 3) -> (1, 224, 224, 3))
    img_array = np.expand_dims(img_array, axis=0)

    return img_array

# Example Usage:
# processed_img = preprocess_image_for_mobilenet("waste_sample.jpg")
# prediction = model.predict(processed_img)
