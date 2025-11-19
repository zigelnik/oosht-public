# PowerShell script to create a public fork of the repository
# This removes business logic files and creates stub replacements

Write-Host "Creating public fork..." -ForegroundColor Cyan

# Step 1: Create a new branch
Write-Host "`nCreating public-fork branch..." -ForegroundColor Yellow
git checkout -b public-fork
if ($LASTEXITCODE -ne 0) {
    Write-Host "Failed to create branch. Make sure you're in a clean git state." -ForegroundColor Red
    exit 1
}

# Step 2: Remove API routes (all contain business logic)
Write-Host "`nRemoving API routes..." -ForegroundColor Yellow
Remove-Item -Recurse -Force "src\pages\api" -ErrorAction SilentlyContinue
Write-Host "Removed src/pages/api/" -ForegroundColor Green

# Step 3: Remove business logic utilities
Write-Host "`nRemoving business logic utilities..." -ForegroundColor Yellow
$utilsToRemove = @(
    "src\utils\multipartUpload.ts",
    "src\utils\uploadQueue.ts",
    "src\utils\nsfwCheck.ts",
    "src\utils\nsfwWorker.ts",
    "src\utils\profanityFilter.ts",
    "src\utils\eventMemberships.ts",
    "src\utils\deleteEventImages.ts",
    "src\utils\eventLock.ts"
)

foreach ($file in $utilsToRemove) {
    if (Test-Path $file) {
        Remove-Item -Force $file
        Write-Host "Removed $file" -ForegroundColor Green
    }
}

# Step 4: Remove Firebase Admin
Write-Host "`nRemoving Firebase Admin..." -ForegroundColor Yellow
Remove-Item -Force "src\lib\firebaseAdmin.ts" -ErrorAction SilentlyContinue
Write-Host "Removed src/lib/firebaseAdmin.ts" -ForegroundColor Green

# Step 5: Remove hooks with business logic
Write-Host "`nRemoving business logic hooks..." -ForegroundColor Yellow
$hooksToRemove = @(
    "src\hooks\useEventData.ts",
    "src\hooks\useEventForm.ts",
    "src\hooks\useImageUpload.ts",
    "src\hooks\useLiveFeedEvent.ts",
    "src\hooks\useLiveFeedPosts.ts",
    "src\hooks\usePostInteractions.ts"
)

foreach ($file in $hooksToRemove) {
    if (Test-Path $file) {
        Remove-Item -Force $file
        Write-Host "Removed $file" -ForegroundColor Green
    }
}

# Step 6: Remove Firestore rules
Write-Host "`nRemoving Firestore rules..." -ForegroundColor Yellow
Remove-Item -Force "firestore.rules" -ErrorAction SilentlyContinue
Remove-Item -Force "firebase_previous.json" -ErrorAction SilentlyContinue
Write-Host "Removed firestore.rules and firebase_previous.json" -ForegroundColor Green

# Step 7: Create stub files directory
Write-Host "`nCreating stub files..." -ForegroundColor Yellow
$stubsDir = "src\utils\stubs"
New-Item -ItemType Directory -Force -Path $stubsDir | Out-Null

Write-Host "`nPublic fork branch created!" -ForegroundColor Green
Write-Host "`nNext steps:" -ForegroundColor Cyan
Write-Host "1. Run the stub file creation script" -ForegroundColor White
Write-Host "2. Update imports in affected files" -ForegroundColor White
Write-Host "3. Test the build" -ForegroundColor White
Write-Host "4. Commit and push to new public repository" -ForegroundColor White