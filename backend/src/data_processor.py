"""
Data preprocessing module for Network Intrusion Detection System (NIDS)
Handles NSL-KDD dataset loading, cleaning, and feature engineering
"""

import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.utils import shuffle
import joblib
import os
import logging
from typing import Tuple, Dict, Any
import urllib.request
import zipfile

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class NIDSDataProcessor:
    """
    Comprehensive data processor for NIDS datasets
    Handles NSL-KDD dataset preprocessing for machine learning
    """
    
    def __init__(self, data_dir: str = "data"):
        self.data_dir = data_dir
        self.scaler = StandardScaler()
        self.label_encoder = LabelEncoder()
        self.feature_columns = []
        self.nsl_kdd_columns = [
            'duration', 'protocol_type', 'service', 'flag', 'src_bytes', 'dst_bytes',
            'land', 'wrong_fragment', 'urgent', 'hot', 'num_failed_logins',
            'logged_in', 'num_compromised', 'root_shell', 'su_attempted', 'num_root',
            'num_file_creations', 'num_shells', 'num_access_files', 'num_outbound_cmds',
            'is_host_login', 'is_guest_login', 'count', 'srv_count', 'serror_rate',
            'srv_serror_rate', 'rerror_rate', 'srv_rerror_rate', 'same_srv_rate',
            'diff_srv_rate', 'srv_diff_host_rate', 'dst_host_count', 'dst_host_srv_count',
            'dst_host_same_srv_rate', 'dst_host_diff_srv_rate', 'dst_host_same_src_port_rate',
            'dst_host_srv_diff_host_rate', 'dst_host_serror_rate', 'dst_host_srv_serror_rate',
            'dst_host_rerror_rate', 'dst_host_srv_rerror_rate', 'label', 'difficulty'
        ]
        
        # Create data directory if it doesn't exist
        os.makedirs(self.data_dir, exist_ok=True)
        
    def download_nsl_kdd_dataset(self) -> bool:
        """
        Download NSL-KDD dataset if not already present
        Returns True if successful, False otherwise
        """
        try:
            base_url = "https://raw.githubusercontent.com/defcom17/NSL_KDD/master/"
            files_to_download = {
                "KDDTrain+.txt": "train_data.txt",
                "KDDTest+.txt": "test_data.txt"
            }
            
            for remote_file, local_file in files_to_download.items():
                local_path = os.path.join(self.data_dir, local_file)
                if not os.path.exists(local_path):
                    logger.info(f"Downloading {remote_file}...")
                    url = base_url + remote_file
                    urllib.request.urlretrieve(url, local_path)
                    logger.info(f"Downloaded {remote_file} to {local_path}")
                else:
                    logger.info(f"{local_file} already exists")
                    
            return True
            
        except Exception as e:
            logger.error(f"Error downloading NSL-KDD dataset: {e}")
            return False
    
    def load_nsl_kdd_data(self, train_file: str = "train_data.txt", 
                         test_file: str = "test_data.txt") -> Tuple[pd.DataFrame, pd.DataFrame]:
        """
        Load NSL-KDD training and testing data
        """
        try:
            # Attempt to download if files don't exist
            train_path = os.path.join(self.data_dir, train_file)
            test_path = os.path.join(self.data_dir, test_file)
            
            if not os.path.exists(train_path) or not os.path.exists(test_path):
                logger.info("Dataset files not found. Attempting to download...")
                if not self.download_nsl_kdd_dataset():
                    raise FileNotFoundError("Could not download NSL-KDD dataset")
            
            # Load training data
            logger.info("Loading training data...")
            train_df = pd.read_csv(train_path, names=self.nsl_kdd_columns)
            
            # Load testing data  
            logger.info("Loading testing data...")
            test_df = pd.read_csv(test_path, names=self.nsl_kdd_columns)
            
            logger.info(f"Training data shape: {train_df.shape}")
            logger.info(f"Testing data shape: {test_df.shape}")
            
            return train_df, test_df
            
        except Exception as e:
            logger.error(f"Error loading NSL-KDD data: {e}")
            # Create sample data if real data is not available
            return self._create_sample_data()
    
    def _create_sample_data(self) -> Tuple[pd.DataFrame, pd.DataFrame]:
        """
        Create sample data for development/testing purposes
        """
        logger.warning("Creating sample data for development")
        
        np.random.seed(42)
        n_samples = 1000
        
        # Create synthetic network traffic features
        data = {
            'duration': np.random.exponential(1, n_samples),
            'protocol_type': np.random.choice(['tcp', 'udp', 'icmp'], n_samples),
            'service': np.random.choice(['http', 'smtp', 'ftp', 'ssh', 'telnet'], n_samples),
            'flag': np.random.choice(['SF', 'S0', 'REJ', 'RSTR'], n_samples),
            'src_bytes': np.random.exponential(100, n_samples),
            'dst_bytes': np.random.exponential(100, n_samples),
            'land': np.random.choice([0, 1], n_samples, p=[0.95, 0.05]),
            'wrong_fragment': np.random.poisson(0.1, n_samples),
            'urgent': np.random.poisson(0.01, n_samples),
            'hot': np.random.poisson(0.1, n_samples),
            'num_failed_logins': np.random.poisson(0.1, n_samples),
            'logged_in': np.random.choice([0, 1], n_samples, p=[0.3, 0.7]),
            'count': np.random.poisson(5, n_samples),
            'srv_count': np.random.poisson(3, n_samples),
        }
        
        # Add more features with random values
        for i in range(len(self.nsl_kdd_columns) - len(data) - 2):  # -2 for label and difficulty
            col_name = self.nsl_kdd_columns[len(data)]
            data[col_name] = np.random.random(n_samples)
        
        # Add labels (70% normal, 30% attack)
        labels = np.random.choice(['normal', 'attack'], n_samples, p=[0.7, 0.3])
        data['label'] = labels
        data['difficulty'] = np.random.randint(0, 21, n_samples)
        
        df = pd.DataFrame(data)
        
        # Split into train and test
        train_df = df.iloc[:800].copy()
        test_df = df.iloc[800:].copy()
        
        return train_df, test_df
    
    def preprocess_data(self, train_df: pd.DataFrame, test_df: pd.DataFrame) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
        """
        Comprehensive preprocessing of NSL-KDD data
        """
        logger.info("Starting data preprocessing...")
        
        # Remove difficulty column as it's not a feature
        if 'difficulty' in train_df.columns:
            train_df = train_df.drop('difficulty', axis=1)
        if 'difficulty' in test_df.columns:
            test_df = test_df.drop('difficulty', axis=1)
        
        # Combine for consistent encoding
        combined_df = pd.concat([train_df, test_df], ignore_index=True)
        
        # Separate features and labels
        X_combined = combined_df.drop('label', axis=1)
        y_combined = combined_df['label']
        
        # Handle categorical variables
        categorical_columns = X_combined.select_dtypes(include=['object']).columns
        logger.info(f"Encoding categorical columns: {list(categorical_columns)}")
        
        X_processed = X_combined.copy()
        
        # One-hot encode categorical variables
        for col in categorical_columns:
            dummies = pd.get_dummies(X_processed[col], prefix=col)
            X_processed = pd.concat([X_processed, dummies], axis=1)
            X_processed = X_processed.drop(col, axis=1)
        
        # Store feature columns for later use
        self.feature_columns = X_processed.columns.tolist()
        
        # Convert to numeric
        X_processed = X_processed.astype(float)
        
        # Handle missing values
        X_processed = X_processed.fillna(0)
        
        # Split back to train and test
        X_train = X_processed.iloc[:len(train_df)]
        X_test = X_processed.iloc[len(train_df):]
        y_train = y_combined.iloc[:len(train_df)]
        y_test = y_combined.iloc[len(train_df):]
        
        # Encode labels (binary classification: normal vs attack)
        y_train_binary = (y_train != 'normal').astype(int)
        y_test_binary = (y_test != 'normal').astype(int)
        
        # Scale features
        logger.info("Scaling features...")
        X_train_scaled = self.scaler.fit_transform(X_train)
        X_test_scaled = self.scaler.transform(X_test)
        
        # Save preprocessors
        self._save_preprocessors()
        
        logger.info(f"Preprocessing complete. Feature shape: {X_train_scaled.shape}")
        logger.info(f"Class distribution - Normal: {(y_train_binary == 0).sum()}, Attack: {(y_train_binary == 1).sum()}")
        
        return X_train_scaled, X_test_scaled, y_train_binary.values, y_test_binary.values
    
    def _save_preprocessors(self):
        """Save scaler and other preprocessors for later use"""
        try:
            scaler_path = os.path.join(self.data_dir, 'scaler.joblib')
            features_path = os.path.join(self.data_dir, 'feature_columns.joblib')
            
            joblib.dump(self.scaler, scaler_path)
            joblib.dump(self.feature_columns, features_path)
            
            logger.info("Preprocessors saved successfully")
        except Exception as e:
            logger.error(f"Error saving preprocessors: {e}")
    
    def load_preprocessors(self):
        """Load saved preprocessors"""
        try:
            scaler_path = os.path.join(self.data_dir, 'scaler.joblib')
            features_path = os.path.join(self.data_dir, 'feature_columns.joblib')
            
            if os.path.exists(scaler_path) and os.path.exists(features_path):
                self.scaler = joblib.load(scaler_path)
                self.feature_columns = joblib.load(features_path)
                logger.info("Preprocessors loaded successfully")
                return True
            else:
                logger.warning("Preprocessor files not found")
                return False
        except Exception as e:
            logger.error(f"Error loading preprocessors: {e}")
            return False
    
    def preprocess_single_sample(self, sample_data: Dict[str, Any]) -> np.ndarray:
        """
        Preprocess a single network traffic sample for real-time prediction
        """
        try:
            # Convert to DataFrame
            sample_df = pd.DataFrame([sample_data])
            
            # Handle missing columns by adding them with default values
            for col in self.feature_columns:
                if col not in sample_df.columns:
                    sample_df[col] = 0
            
            # Reorder columns to match training data
            sample_df = sample_df.reindex(columns=self.feature_columns, fill_value=0)
            
            # Scale the features
            sample_scaled = self.scaler.transform(sample_df)
            
            return sample_scaled[0]
            
        except Exception as e:
            logger.error(f"Error preprocessing single sample: {e}")
            # Return zeros if preprocessing fails
            return np.zeros(len(self.feature_columns))

def main():
    """Test the data processor"""
    processor = NIDSDataProcessor()
    
    # Load and preprocess data
    train_df, test_df = processor.load_nsl_kdd_data()
    X_train, X_test, y_train, y_test = processor.preprocess_data(train_df, test_df)
    
    print(f"Training set shape: {X_train.shape}")
    print(f"Test set shape: {X_test.shape}")
    print(f"Number of features: {len(processor.feature_columns)}")
    print(f"Attack rate in training: {y_train.mean():.2%}")

if __name__ == "__main__":
    main()