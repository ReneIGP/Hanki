import React, { useState, useRef } from 'react';
import './FileUploader.css';

interface FileUploaderProps {
  apiEndpoint: string; 
}

const FileUploader: React.FC<FileUploaderProps> = ({ apiEndpoint }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false); 
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSelectClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) setSelectedFile(file);
  };

//--------------------------------------------------------------------------------------------------------------------------------
  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault(); 
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    
    const file = event.dataTransfer.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  //--------------------------------------------------------------------------------------------------------------------------------

  const handleUpload = async () => {
    if (!selectedFile) return;

    const formData = new FormData();
    formData.append('uploaded_file', selectedFile);

    try {
      const response = await fetch(apiEndpoint, {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        alert("Upload Successful!");
        setSelectedFile(null); 
      } else {
        alert("Upload Failed");
      }
    } catch (error) {
      console.error("Error:", error);
      alert("Error uploading file.");
    }
  };

  return (
    <div className="uploader-container">
      <div 
        className={`upload-box-border ${isDragging ? 'dragging' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <p>
            {isDragging ? "Drop it here!" : "Drag & Drop files here or click select"}
        </p>

        <button className="select-btn" onClick={handleSelectClick}>
          Select Files
        </button>

        <input 
          type="file" 
          ref={fileInputRef}
          onChange={handleFileChange}
          style={{ display: 'none' }} 
        />

        {selectedFile && (
          <div className="preview-area">
            <p>Selected: <strong>{selectedFile.name}</strong></p>
            <button className="confirm-btn" onClick={handleUpload}>
              Confirm Upload
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default FileUploader;