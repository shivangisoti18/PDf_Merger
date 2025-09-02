class PDFMerger {
    constructor() {
        this.files = [];
        this.initializeElements();
        this.attachEventListeners();
    }

    initializeElements() {
        this.dropZone = document.getElementById('dropZone');
        this.fileInput = document.getElementById('fileInput');
        this.browseBtn = document.getElementById('browseBtn');
        this.fileList = document.getElementById('fileList');
        this.mergeBtn = document.getElementById('mergeBtn');
    }

    attachEventListeners() {
        // File input change
        this.fileInput.addEventListener('change', (e) => {
            console.log('File input changed, files:', e.target.files.length);
            if (e.target.files.length > 0) {
                this.handleFiles(e.target.files);
            }
        });

        // Browse button click
        this.browseBtn.addEventListener('click', () => {
            this.fileInput.click();
        });

        // Drop zone click
        this.dropZone.addEventListener('click', () => {
            this.fileInput.click();
        });

        // Drag and drop events
        this.dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.dropZone.classList.add('dragover');
        });

        this.dropZone.addEventListener('dragleave', (e) => {
            e.preventDefault();
            this.dropZone.classList.remove('dragover');
        });

        this.dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            this.dropZone.classList.remove('dragover');
            console.log('Files dropped:', e.dataTransfer.files.length);
            if (e.dataTransfer.files.length > 0) {
                this.handleFiles(e.dataTransfer.files);
            }
        });

        // Merge button click
        this.mergeBtn.addEventListener('click', () => {
            this.mergePDFs();
        });
    }

    handleFiles(fileList) {
        console.log('Files received:', fileList.length);
        
        // Convert FileList to Array and filter PDF files
        const allFiles = Array.from(fileList);
        console.log('All files:', allFiles.map(f => `${f.name} (${f.type})`));
        
        // Check for PDF files by both MIME type and file extension
        const pdfFiles = allFiles.filter(file => {
            const isPdfMimeType = file.type === 'application/pdf';
            const isPdfExtension = file.name.toLowerCase().endsWith('.pdf');
            return isPdfMimeType || isPdfExtension;
        });
        
        console.log('PDF files found:', pdfFiles.length);
        
        if (pdfFiles.length === 0) {
            alert('Please select PDF files only.');
            return;
        }

        // Track how many files were actually added
        let addedCount = 0;
        
        // Add new files to the existing list
        pdfFiles.forEach(file => {
            // Check if file already exists
            const exists = this.files.some(existingFile => 
                existingFile.name === file.name && existingFile.size === file.size
            );
            
            if (!exists) {
                this.files.push(file);
                addedCount++;
                console.log('Added file:', file.name);
            } else {
                console.log('File already exists:', file.name);
            }
        });

        console.log(`Added ${addedCount} new files. Total files: ${this.files.length}`);
        
        this.updateFileList();
        this.updateMergeButton();
        
        // Clear the file input
        this.fileInput.value = '';
        
        // Show feedback to user
        if (addedCount > 0) {
            const message = addedCount === 1 ? 
                `Added ${addedCount} PDF file` : 
                `Added ${addedCount} PDF files`;
            console.log(message);
        }
    }

    updateFileList() {
        this.fileList.innerHTML = '';
        
        this.files.forEach((file, index) => {
            const fileItem = document.createElement('div');
            fileItem.className = 'file-item';
            
            // Create elements separately for better control
            const fileIcon = document.createElement('div');
            fileIcon.className = 'file-icon';
            fileIcon.innerHTML = '<i class="fas fa-file-pdf"></i>';
            
            const fileInfo = document.createElement('div');
            fileInfo.className = 'file-info';
            fileInfo.innerHTML = `
                <div class="file-name">${file.name}</div>
                <div class="file-size">${this.formatFileSize(file.size)}</div>
            `;
            
            const removeButton = document.createElement('button');
            removeButton.className = 'file-remove';
            removeButton.innerHTML = '<i class="fas fa-times"></i>';
            removeButton.title = 'Remove file';
            
            // Add event listener for remove button
            removeButton.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.removeFile(index);
            });
            
            // Append all elements
            fileItem.appendChild(fileIcon);
            fileItem.appendChild(fileInfo);
            fileItem.appendChild(removeButton);
            
            this.fileList.appendChild(fileItem);
        });
    }

    removeFile(index) {
        if (index >= 0 && index < this.files.length) {
            const removedFile = this.files[index];
            this.files.splice(index, 1);
            console.log('Removed file:', removedFile.name);
            console.log('Remaining files:', this.files.length);
            
            this.updateFileList();
            this.updateMergeButton();
            
            // Show feedback if no files left
            if (this.files.length === 0) {
                console.log('All files removed');
            }
        } else {
            console.error('Invalid file index:', index);
        }
    }

    updateMergeButton() {
        this.mergeBtn.disabled = this.files.length < 2;
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    async mergePDFs() {
        if (this.files.length < 2) {
            alert('Please select at least 2 PDF files to merge.');
            return;
        }

        // Show loading state
        document.body.classList.add('loading');
        this.mergeBtn.innerHTML = '<i class="fas fa-spinner"></i> Merging PDFs...';
        this.mergeBtn.disabled = true;

        try {
            // Create a new PDF document
            const mergedPdf = await PDFLib.PDFDocument.create();

            // Process each file
            for (const file of this.files) {
                const arrayBuffer = await file.arrayBuffer();
                const pdf = await PDFLib.PDFDocument.load(arrayBuffer);
                const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
                
                copiedPages.forEach((page) => mergedPdf.addPage(page));
            }

            // Save the merged PDF
            const pdfBytes = await mergedPdf.save();
            
            // Create download link
            const blob = new Blob([pdfBytes], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = 'merged-document.pdf';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            
            // Clean up
            URL.revokeObjectURL(url);
            
            // Show success message
            alert('PDFs merged successfully! The file has been downloaded.');
            
        } catch (error) {
            console.error('Error merging PDFs:', error);
            alert('Error merging PDFs. Please make sure all files are valid PDF documents.');
        } finally {
            // Reset loading state
            document.body.classList.remove('loading');
            this.mergeBtn.innerHTML = '<i class="fas fa-compress-arrows-alt"></i> Merge PDFs';
            this.updateMergeButton();
        }
    }
}

// Initialize the PDF merger when the page loads
let pdfMerger;
document.addEventListener('DOMContentLoaded', () => {
    pdfMerger = new PDFMerger();
});
