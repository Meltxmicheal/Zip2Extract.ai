# Migration Verification Script (Windows PowerShell)
# Verify AWS to Cloudinary migration was successful

Write-Host "🔍 Verifying AWS to Cloudinary Migration..." -ForegroundColor Cyan
Write-Host "=================================================="
Write-Host ""

$ERRORS = 0
$WARNINGS = 0

# Test 1: Check aws.js is deleted
Write-Host "1. Checking aws.js is deleted..."
if (Test-Path "backend\config\aws.js") {
    Write-Host "❌ FAIL: aws.js still exists" -ForegroundColor Red
    $ERRORS++
} else {
    Write-Host "✅ PASS: aws.js deleted" -ForegroundColor Green
}
Write-Host ""

# Test 2: Check cloudinary.js exists
Write-Host "2. Checking cloudinary.js exists..."
if (Test-Path "backend\config\cloudinary.js") {
    Write-Host "✅ PASS: cloudinary.js created" -ForegroundColor Green
} else {
    Write-Host "❌ FAIL: cloudinary.js not found" -ForegroundColor Red
    $ERRORS++
}
Write-Host ""

# Test 3: Check for AWS imports in code
Write-Host "3. Checking for AWS imports in code..."
$aws_imports = Get-ChildItem -Path backend -Recurse -Include "*.js" -Exclude node_modules | 
  Select-String -Pattern "require.*aws-sdk|require.*multer-s3|from.*aws-sdk" | 
  Measure-Object | Select-Object -ExpandProperty Count

if ($aws_imports -eq 0) {
    Write-Host "✅ PASS: No AWS imports found" -ForegroundColor Green
} else {
    Write-Host "❌ FAIL: Found $aws_imports AWS imports" -ForegroundColor Red
    $ERRORS++
}
Write-Host ""

# Test 4: Check cloudinary.js has Cloudinary config
Write-Host "4. Checking cloudinary.js configuration..."
$content = Get-Content "backend\config\cloudinary.js" -Raw
if ($content -match "cloudinary\.config") {
    Write-Host "✅ PASS: cloudinary.js properly configured" -ForegroundColor Green
} else {
    Write-Host "❌ FAIL: cloudinary.js missing config" -ForegroundColor Red
    $ERRORS++
}
Write-Host ""

# Test 5: Check uploadMiddleware.js uses Cloudinary
Write-Host "5. Checking uploadMiddleware.js uses Cloudinary..."
$content = Get-Content "backend\middleware\uploadMiddleware.js" -Raw
if ($content -match "CloudinaryStorage|multer-storage-cloudinary") {
    Write-Host "✅ PASS: uploadMiddleware.js uses Cloudinary" -ForegroundColor Green
} else {
    Write-Host "❌ FAIL: uploadMiddleware.js doesn't use Cloudinary" -ForegroundColor Red
    $ERRORS++
}
Write-Host ""

# Test 6: Check uploadController.js updated for Cloudinary
Write-Host "6. Checking uploadController.js uses file path..."
$content = Get-Content "backend\controllers\uploadController.js" -Raw
if ($content -match "req\.file\.path") {
    Write-Host "✅ PASS: uploadController.js updated for Cloudinary" -ForegroundColor Green
} else {
    Write-Host "⚠️  WARNING: uploadController may not use file path" -ForegroundColor Yellow
    $WARNINGS++
}
Write-Host ""

# Test 7: Check zipProcessor.js doesn't use S3
Write-Host "7. Checking zipProcessor.js has no S3 code..."
$content = Get-Content "backend\services\zipProcessor.js" -Raw
$s3_refs = ([regex]::Matches($content, "AWS|s3\.")).Count
if ($s3_refs -eq 0) {
    Write-Host "✅ PASS: zipProcessor.js has no S3 references" -ForegroundColor Green
} else {
    Write-Host "❌ FAIL: zipProcessor.js still has $s3_refs S3 references" -ForegroundColor Red
    $ERRORS++
}
Write-Host ""

# Test 8: Check zipProcessor.js uses HTTPS
Write-Host "8. Checking zipProcessor.js uses HTTPS download..."
if ($content -match "https|downloadFile") {
    Write-Host "✅ PASS: zipProcessor.js uses HTTPS download" -ForegroundColor Green
} else {
    Write-Host "⚠️  WARNING: zipProcessor.js may not use HTTPS" -ForegroundColor Yellow
    $WARNINGS++
}
Write-Host ""

# Test 9: Check .env.example has Cloudinary vars
Write-Host "9. Checking .env.example has Cloudinary variables..."
$content = Get-Content ".env.example" -Raw
$cloud_vars = ([regex]::Matches($content, "CLOUDINARY_")).Count
if ($cloud_vars -ge 3) {
    Write-Host "✅ PASS: .env.example has Cloudinary variables" -ForegroundColor Green
} else {
    Write-Host "❌ FAIL: .env.example missing Cloudinary variables" -ForegroundColor Red
    $ERRORS++
}
Write-Host ""

# Test 10: Check .env.example doesn't have AWS vars
Write-Host "10. Checking .env.example has no AWS variables..."
$aws_vars = ([regex]::Matches($content, "AWS_")).Count
if ($aws_vars -eq 0) {
    Write-Host "✅ PASS: .env.example has no AWS variables" -ForegroundColor Green
} else {
    Write-Host "❌ FAIL: .env.example still has AWS variables" -ForegroundColor Red
    $ERRORS++
}
Write-Host ""

# Test 11: Check package.json has cloudinary
Write-Host "11. Checking package.json has cloudinary dependencies..."
$content = Get-Content "backend\package.json" -Raw
if (($content -match '"cloudinary"') -and ($content -match '"multer-storage-cloudinary"')) {
    Write-Host "✅ PASS: package.json has Cloudinary dependencies" -ForegroundColor Green
} else {
    Write-Host "❌ FAIL: package.json missing Cloudinary dependencies" -ForegroundColor Red
    $ERRORS++
}
Write-Host ""

# Test 12: Check package.json doesn't have aws-sdk or multer-s3
Write-Host "12. Checking package.json has no AWS dependencies..."
if (($content -notmatch '"aws-sdk"') -and ($content -notmatch '"multer-s3"')) {
    Write-Host "✅ PASS: package.json has no AWS dependencies" -ForegroundColor Green
} else {
    Write-Host "❌ FAIL: package.json still has AWS dependencies" -ForegroundColor Red
    $ERRORS++
}
Write-Host ""

# Test 13: Check documentation exists
Write-Host "13. Checking documentation files..."
$docs = 0
if (Test-Path "CLOUDINARY_QUICKSTART.md") { $docs++ }
if (Test-Path "CLOUDINARY_SETUP.md") { $docs++ }
if (Test-Path "MIGRATION_AWS_TO_CLOUDINARY.md") { $docs++ }
if (Test-Path "CLOUDINARY_MIGRATION_COMPLETE.md") { $docs++ }

if ($docs -eq 4) {
    Write-Host "✅ PASS: All documentation files exist" -ForegroundColor Green
} else {
    Write-Host "⚠️  WARNING: Only $docs/4 documentation files found" -ForegroundColor Yellow
    $WARNINGS++
}
Write-Host ""

# Summary
Write-Host "=================================================="
Write-Host "📊 VERIFICATION SUMMARY" -ForegroundColor Cyan
Write-Host "=================================================="
Write-Host ""

if ($ERRORS -eq 0) {
    Write-Host "✅ All critical checks passed!" -ForegroundColor Green
} else {
    Write-Host "❌ $ERRORS critical issues found" -ForegroundColor Red
}

if ($WARNINGS -gt 0) {
    Write-Host "⚠️  $WARNINGS warnings" -ForegroundColor Yellow
}

Write-Host ""

if ($ERRORS -eq 0) {
    Write-Host "Migration is successful! 🎉" -ForegroundColor Green
    Write-Host ""
    Write-Host "Next steps:"
    Write-Host "1. cd backend; npm install"
    Write-Host "2. Create Cloudinary account at https://cloudinary.com"
    Write-Host "3. Add credentials to backend\.env"
    Write-Host "4. npm run dev"
    Write-Host "5. Test upload at http://localhost:3000"
    Write-Host ""
    Write-Host "For more info, see:"
    Write-Host "  - CLOUDINARY_QUICKSTART.md"
    Write-Host "  - CLOUDINARY_SETUP.md"
    Write-Host "  - CLOUDINARY_MIGRATION_COMPLETE.md"
} else {
    Write-Host "WARNING: Migration has issues. Please review above." -ForegroundColor Red
}
