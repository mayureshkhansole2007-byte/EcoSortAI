import os
import tensorflow as tf
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.layers import Dense, GlobalAveragePooling2D, Dropout
from tensorflow.keras.models import Model
from tensorflow.keras.optimizers import Adam
from tensorflow.keras.preprocessing.image import ImageDataGenerator

# 1. Dataset Configuration
# Note: You need to download the dataset locally to use this script.
# Structure: dataset/train/class_name/image.jpg
DATASET_PATH = 'waste_dataset'
IMG_SIZE = (224, 224)
BATCH_SIZE = 32
CLASSES = ['Plastic', 'Metal', 'Paper', 'Glass', 'Organic', 'E-waste']

def build_model(num_classes):
    # Load pre-trained MobileNetV2 without top layers
    base_model = MobileNetV2(weights='imagenet', include_top=False, input_shape=(224, 224, 3))
    
    # Freeze the base model layers
    base_model.trainable = False
    
    # Add custom head for waste classification
    x = base_model.output
    x = GlobalAveragePooling2D()(x)
    x = Dense(512, activation='relu')(x)
    x = Dropout(0.5)(x)
    predictions = Dense(num_classes, activation='softmax')(x)
    
    model = Model(inputs=base_model.input, outputs=predictions)
    return model

def train():
    # 2. Data Augmentation
    train_datagen = ImageDataGenerator(
        rescale=1./255,
        rotation_range=20,
        width_shift_range=0.2,
        height_shift_range=0.2,
        horizontal_flip=True,
        validation_split=0.2
    )

    train_generator = train_datagen.flow_from_directory(
        DATASET_PATH,
        target_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        class_mode='categorical',
        subset='training'
    )

    val_generator = train_datagen.flow_from_directory(
        DATASET_PATH,
        target_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        class_mode='categorical',
        subset='validation'
    )

    # 3. Compile and Train
    model = build_model(len(CLASSES))
    model.compile(optimizer=Adam(learning_rate=0.001), 
                  loss='categorical_crossentropy', 
                  metrics=['accuracy'])

    print("Starting training...")
    model.fit(
        train_generator,
        epochs=10,
        validation_data=val_generator
    )

    # 4. Save Model
    model.save('waste_mobile_net.h5')
    print("Model saved as waste_mobile_net.h5")

if __name__ == "__main__":
    # Ensure directory exists before running
    if os.path.exists(DATASET_PATH):
        train()
    else:
        print(f"Error: {DATASET_PATH} not found. Please setup your dataset first.")
