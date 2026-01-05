"""
Machine Learning model implementation for Network Intrusion Detection System (NIDS)
Uses TensorFlow/Keras to build and train deep learning models for network traffic classification
"""

import tensorflow as tf
from tensorflow.keras.models import Sequential, load_model
from tensorflow.keras.layers import Dense, Dropout, BatchNormalization, Input
from tensorflow.keras.optimizers import Adam
from tensorflow.keras.callbacks import EarlyStopping, ModelCheckpoint, ReduceLROnPlateau
from tensorflow.keras.regularizers import l2
import numpy as np
import pandas as pd
from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score
import matplotlib.pyplot as plt
import seaborn as sns
import os
import logging
from typing import Tuple, Dict, Any, Optional
import joblib
from datetime import datetime

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class NIDSModel:
    """
    Deep Learning model for Network Intrusion Detection
    Implements binary classification (Normal vs Attack) using TensorFlow/Keras
    """
    
    def __init__(self, model_dir: str = "models", input_dim: Optional[int] = None):
        self.model_dir = model_dir
        self.model = None
        self.input_dim = input_dim
        self.history = None
        
        # Create models directory
        os.makedirs(self.model_dir, exist_ok=True)
        
        # Set random seeds for reproducibility
        tf.random.set_seed(42)
        np.random.seed(42)
    
    def build_model(self, input_dim: int, model_type: str = "deep") -> tf.keras.Model:
        """
        Build neural network architecture for intrusion detection
        
        Args:
            input_dim: Number of input features
            model_type: Type of model architecture ('simple', 'deep', or 'advanced')
        
        Returns:
            Compiled Keras model
        """
        self.input_dim = input_dim
        
        if model_type == "simple":
            model = self._build_simple_model(input_dim)
        elif model_type == "deep":
            model = self._build_deep_model(input_dim)
        elif model_type == "advanced":
            model = self._build_advanced_model(input_dim)
        else:
            raise ValueError(f"Unknown model type: {model_type}")
        
        # Compile model
        model.compile(
            optimizer=Adam(learning_rate=0.001),
            loss='binary_crossentropy',
            metrics=['accuracy', 'precision', 'recall', tf.keras.metrics.AUC()]
        )
        
        self.model = model
        logger.info(f"Built {model_type} model with input dimension: {input_dim}")
        
        return model
    
    def _build_simple_model(self, input_dim: int) -> tf.keras.Model:
        """Simple feedforward neural network"""
        model = Sequential([
            Input(shape=(input_dim,)),
            Dense(64, activation='relu'),
            Dropout(0.3),
            Dense(32, activation='relu'),
            Dropout(0.3),
            Dense(1, activation='sigmoid')
        ])
        
        return model
    
    def _build_deep_model(self, input_dim: int) -> tf.keras.Model:
        """Deep neural network with batch normalization"""
        model = Sequential([
            Input(shape=(input_dim,)),
            
            # First hidden layer
            Dense(128, activation='relu', kernel_regularizer=l2(0.001)),
            BatchNormalization(),
            Dropout(0.4),
            
            # Second hidden layer
            Dense(64, activation='relu', kernel_regularizer=l2(0.001)),
            BatchNormalization(),
            Dropout(0.3),
            
            # Third hidden layer
            Dense(32, activation='relu', kernel_regularizer=l2(0.001)),
            BatchNormalization(),
            Dropout(0.2),
            
            # Output layer
            Dense(1, activation='sigmoid')
        ])
        
        return model
    
    def _build_advanced_model(self, input_dim: int) -> tf.keras.Model:
        """Advanced architecture with more layers and residual connections"""
        inputs = Input(shape=(input_dim,))
        
        # First block
        x = Dense(256, activation='relu', kernel_regularizer=l2(0.001))(inputs)
        x = BatchNormalization()(x)
        x = Dropout(0.4)(x)
        
        # Second block with residual connection
        residual = Dense(128, activation='relu', kernel_regularizer=l2(0.001))(x)
        x = Dense(128, activation='relu', kernel_regularizer=l2(0.001))(x)
        x = BatchNormalization()(x)
        x = tf.keras.layers.Add()([x, residual])
        x = Dropout(0.3)(x)
        
        # Third block
        x = Dense(64, activation='relu', kernel_regularizer=l2(0.001))(x)
        x = BatchNormalization()(x)
        x = Dropout(0.2)(x)
        
        # Output
        outputs = Dense(1, activation='sigmoid')(x)
        
        model = tf.keras.Model(inputs=inputs, outputs=outputs)
        return model
    
    def train(self, X_train: np.ndarray, y_train: np.ndarray, 
              X_val: np.ndarray, y_val: np.ndarray,
              epochs: int = 100, batch_size: int = 32,
              model_name: str = "nids_model") -> Dict[str, Any]:
        """
        Train the neural network model
        
        Args:
            X_train: Training features
            y_train: Training labels
            X_val: Validation features
            y_val: Validation labels
            epochs: Number of training epochs
            batch_size: Batch size for training
            model_name: Name for saved model
        
        Returns:
            Training history and metrics
        """
        if self.model is None:
            raise ValueError("Model not built. Call build_model() first.")
        
        logger.info("Starting model training...")
        
        # Define callbacks
        callbacks = [
            EarlyStopping(
                monitor='val_loss',
                patience=15,
                restore_best_weights=True,
                verbose=1
            ),
            ModelCheckpoint(
                filepath=os.path.join(self.model_dir, f"{model_name}_best.h5"),
                monitor='val_loss',
                save_best_only=True,
                verbose=1
            ),
            ReduceLROnPlateau(
                monitor='val_loss',
                factor=0.5,
                patience=10,
                min_lr=1e-7,
                verbose=1
            )
        ]
        
        # Train model
        history = self.model.fit(
            X_train, y_train,
            validation_data=(X_val, y_val),
            epochs=epochs,
            batch_size=batch_size,
            callbacks=callbacks,
            verbose=1
        )
        
        self.history = history
        
        # Save final model
        model_path = os.path.join(self.model_dir, f"{model_name}.h5")
        self.model.save(model_path)
        
        # Calculate metrics
        train_loss, train_acc, train_prec, train_rec, train_auc = self.model.evaluate(X_train, y_train, verbose=0)
        val_loss, val_acc, val_prec, val_rec, val_auc = self.model.evaluate(X_val, y_val, verbose=0)
        
        metrics = {
            'train_accuracy': train_acc,
            'train_precision': train_prec,
            'train_recall': train_rec,
            'train_auc': train_auc,
            'val_accuracy': val_acc,
            'val_precision': val_prec,
            'val_recall': val_rec,
            'val_auc': val_auc,
            'model_path': model_path
        }
        
        logger.info("Training completed successfully!")
        logger.info(f"Final Validation Accuracy: {val_acc:.4f}")
        logger.info(f"Final Validation AUC: {val_auc:.4f}")
        
        return metrics
    
    def evaluate(self, X_test: np.ndarray, y_test: np.ndarray, 
                 verbose: bool = True) -> Dict[str, Any]:
        """
        Evaluate model performance on test data
        
        Args:
            X_test: Test features
            y_test: Test labels
            verbose: Whether to print detailed results
        
        Returns:
            Evaluation metrics
        """
        if self.model is None:
            raise ValueError("Model not loaded. Load a model first.")
        
        # Get predictions
        y_pred_prob = self.model.predict(X_test)
        y_pred = (y_pred_prob > 0.5).astype(int).flatten()
        
        # Calculate metrics
        test_loss, test_acc, test_prec, test_rec, test_auc = self.model.evaluate(X_test, y_test, verbose=0)
        
        # Additional metrics
        roc_auc = roc_auc_score(y_test, y_pred_prob)
        
        if verbose:
            logger.info("=== Model Evaluation Results ===")
            logger.info(f"Accuracy: {test_acc:.4f}")
            logger.info(f"Precision: {test_prec:.4f}")
            logger.info(f"Recall: {test_rec:.4f}")
            logger.info(f"AUC: {test_auc:.4f}")
            logger.info(f"ROC-AUC: {roc_auc:.4f}")
            
            # Classification report
            logger.info("\\nClassification Report:")
            print(classification_report(y_test, y_pred, target_names=['Normal', 'Attack']))
            
            # Confusion Matrix
            cm = confusion_matrix(y_test, y_pred)
            logger.info(f"\\nConfusion Matrix:")
            logger.info(f"True Negatives: {cm[0,0]}, False Positives: {cm[0,1]}")
            logger.info(f"False Negatives: {cm[1,0]}, True Positives: {cm[1,1]}")
        
        return {
            'accuracy': test_acc,
            'precision': test_prec,
            'recall': test_rec,
            'auc': test_auc,
            'roc_auc': roc_auc,
            'confusion_matrix': confusion_matrix(y_test, y_pred).tolist(),
            'classification_report': classification_report(y_test, y_pred, target_names=['Normal', 'Attack'], output_dict=True)
        }
    
    def predict(self, X: np.ndarray, threshold: float = 0.5) -> Tuple[np.ndarray, np.ndarray]:
        """
        Make predictions on new data
        
        Args:
            X: Input features
            threshold: Classification threshold
        
        Returns:
            Tuple of (predicted_classes, predicted_probabilities)
        """
        if self.model is None:
            raise ValueError("Model not loaded. Load a model first.")
        
        probabilities = self.model.predict(X)
        predictions = (probabilities > threshold).astype(int).flatten()
        
        return predictions, probabilities.flatten()
    
    def predict_single(self, sample: np.ndarray, threshold: float = 0.5) -> Dict[str, Any]:
        """
        Predict on a single sample
        
        Args:
            sample: Single sample features
            threshold: Classification threshold
        
        Returns:
            Prediction result with confidence
        """
        if len(sample.shape) == 1:
            sample = sample.reshape(1, -1)
        
        probability = self.model.predict(sample, verbose=0)[0][0]
        prediction = int(probability > threshold)
        confidence = probability if prediction == 1 else (1 - probability)
        
        return {
            'prediction': prediction,
            'probability': float(probability),
            'confidence': float(confidence),
            'label': 'Attack' if prediction == 1 else 'Normal'
        }
    
    def load_model(self, model_path: str):
        """Load a saved model"""
        try:
            self.model = load_model(model_path)
            logger.info(f"Model loaded successfully from {model_path}")
        except Exception as e:
            logger.error(f"Error loading model: {e}")
            raise
    
    def save_model(self, model_path: str):
        """Save the current model"""
        if self.model is None:
            raise ValueError("No model to save")
        
        try:
            self.model.save(model_path)
            logger.info(f"Model saved successfully to {model_path}")
        except Exception as e:
            logger.error(f"Error saving model: {e}")
            raise
    
    def plot_training_history(self, save_path: Optional[str] = None):
        """Plot training history"""
        if self.history is None:
            logger.warning("No training history available")
            return
        
        plt.figure(figsize=(15, 5))
        
        # Plot accuracy
        plt.subplot(1, 3, 1)
        plt.plot(self.history.history['accuracy'], label='Training Accuracy')
        plt.plot(self.history.history['val_accuracy'], label='Validation Accuracy')
        plt.title('Model Accuracy')
        plt.xlabel('Epoch')
        plt.ylabel('Accuracy')
        plt.legend()
        
        # Plot loss
        plt.subplot(1, 3, 2)
        plt.plot(self.history.history['loss'], label='Training Loss')
        plt.plot(self.history.history['val_loss'], label='Validation Loss')
        plt.title('Model Loss')
        plt.xlabel('Epoch')
        plt.ylabel('Loss')
        plt.legend()
        
        # Plot AUC
        plt.subplot(1, 3, 3)
        plt.plot(self.history.history['auc'], label='Training AUC')
        plt.plot(self.history.history['val_auc'], label='Validation AUC')
        plt.title('Model AUC')
        plt.xlabel('Epoch')
        plt.ylabel('AUC')
        plt.legend()
        
        plt.tight_layout()
        
        if save_path:
            plt.savefig(save_path, dpi=300, bbox_inches='tight')
            logger.info(f"Training history plot saved to {save_path}")
        
        plt.show()

def main():
    """Test the NIDS model"""
    from data_processor import NIDSDataProcessor
    from sklearn.model_selection import train_test_split
    
    # Load and preprocess data
    processor = NIDSDataProcessor()
    train_df, test_df = processor.load_nsl_kdd_data()
    X_train_full, X_test, y_train_full, y_test = processor.preprocess_data(train_df, test_df)
    
    # Split training data for validation
    X_train, X_val, y_train, y_val = train_test_split(
        X_train_full, y_train_full, test_size=0.2, random_state=42, stratify=y_train_full
    )
    
    # Create and train model
    model = NIDSModel()
    model.build_model(input_dim=X_train.shape[1], model_type="deep")
    
    # Train model
    metrics = model.train(X_train, y_train, X_val, y_val, epochs=50, model_name="nids_deep_model")
    
    # Evaluate on test set
    test_metrics = model.evaluate(X_test, y_test)
    
    print("Training completed successfully!")
    print(f"Test Accuracy: {test_metrics['accuracy']:.4f}")
    print(f"Test AUC: {test_metrics['auc']:.4f}")

if __name__ == "__main__":
    main()