#!/bin/bash
# Migration Verification Script
# Verify AWS to Cloudinary migration was successful

echo "🔍 Verifying AWS to Cloudinary Migration..."
echo "=================================================="
echo ""

ERRORS=0
WARNINGS=0

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test 1: Check aws.js is deleted
echo "1. Checking aws.js is deleted..."
if [ -f "backend/config/aws.js" ]; then
  echo -e "${RED}❌ FAIL: aws.js still exists${NC}"
  ERRORS=$((ERRORS + 1))
else
  echo -e "${GREEN}✅ PASS: aws.js deleted${NC}"
fi
echo ""

# Test 2: Check cloudinary.js exists
echo "2. Checking cloudinary.js exists..."
if [ -f "backend/config/cloudinary.js" ]; then
  echo -e "${GREEN}✅ PASS: cloudinary.js created${NC}"
else
  echo -e "${RED}❌ FAIL: cloudinary.js not found${NC}"
  ERRORS=$((ERRORS + 1))
fi
echo ""

# Test 3: Check for AWS imports in code
echo "3. Checking for AWS imports in code..."
AWS_IMPORTS=$(grep -r "require.*aws-sdk\|require.*multer-s3\|from.*aws-sdk" backend/ --exclude-dir=node_modules --exclude-dir=logs 2>/dev/null | grep -v ".git" | wc -l)
if [ "$AWS_IMPORTS" -eq 0 ]; then
  echo -e "${GREEN}✅ PASS: No AWS imports found${NC}"
else
  echo -e "${RED}❌ FAIL: Found $AWS_IMPORTS AWS imports${NC}"
  ERRORS=$((ERRORS + 1))
fi
echo ""

# Test 4: Check cloudinary.js has Cloudinary config
echo "4. Checking cloudinary.js configuration..."
if grep -q "cloudinary.config" backend/config/cloudinary.js; then
  echo -e "${GREEN}✅ PASS: cloudinary.js properly configured${NC}"
else
  echo -e "${RED}❌ FAIL: cloudinary.js missing config${NC}"
  ERRORS=$((ERRORS + 1))
fi
echo ""

# Test 5: Check uploadMiddleware.js uses Cloudinary
echo "5. Checking uploadMiddleware.js uses Cloudinary..."
if grep -q "CloudinaryStorage\|multer-storage-cloudinary" backend/middleware/uploadMiddleware.js; then
  echo -e "${GREEN}✅ PASS: uploadMiddleware.js uses Cloudinary${NC}"
else
  echo -e "${RED}❌ FAIL: uploadMiddleware.js doesn't use Cloudinary${NC}"
  ERRORS=$((ERRORS + 1))
fi
echo ""

# Test 6: Check uploadController.js updated for Cloudinary
echo "6. Checking uploadController.js uses req.file.path..."
if grep -q "req.file.path" backend/controllers/uploadController.js; then
  echo -e "${GREEN}✅ PASS: uploadController.js updated for Cloudinary${NC}"
else
  echo -e "${YELLOW}⚠️  WARNING: uploadController.js may not use req.file.path${NC}"
  WARNINGS=$((WARNINGS + 1))
fi
echo ""

# Test 7: Check zipProcessor.js doesn't use S3
echo "7. Checking zipProcessor.js has no S3 code..."
S3_REFS=$(grep -c "AWS\|s3\." backend/services/zipProcessor.js 2>/dev/null || echo "0")
if [ "$S3_REFS" -eq 0 ]; then
  echo -e "${GREEN}✅ PASS: zipProcessor.js has no S3 references${NC}"
else
  echo -e "${RED}❌ FAIL: zipProcessor.js still has S3 references${NC}"
  ERRORS=$((ERRORS + 1))
fi
echo ""

# Test 8: Check zipProcessor.js uses HTTPS
echo "8. Checking zipProcessor.js uses HTTPS download..."
if grep -q "https\|downloadFile" backend/services/zipProcessor.js; then
  echo -e "${GREEN}✅ PASS: zipProcessor.js uses HTTPS download${NC}"
else
  echo -e "${YELLOW}⚠️  WARNING: zipProcessor.js may not use HTTPS${NC}"
  WARNINGS=$((WARNINGS + 1))
fi
echo ""

# Test 9: Check .env.example has Cloudinary vars
echo "9. Checking .env.example has Cloudinary variables..."
CLOUD_VARS=$(grep -c "CLOUDINARY_" .env.example 2>/dev/null || echo "0")
if [ "$CLOUD_VARS" -ge 3 ]; then
  echo -e "${GREEN}✅ PASS: .env.example has Cloudinary variables${NC}"
else
  echo -e "${RED}❌ FAIL: .env.example missing Cloudinary variables${NC}"
  ERRORS=$((ERRORS + 1))
fi
echo ""

# Test 10: Check .env.example doesn't have AWS vars
echo "10. Checking .env.example has no AWS variables..."
AWS_VARS=$(grep -c "AWS_" .env.example 2>/dev/null || echo "0")
if [ "$AWS_VARS" -eq 0 ]; then
  echo -e "${GREEN}✅ PASS: .env.example has no AWS variables${NC}"
else
  echo -e "${RED}❌ FAIL: .env.example still has AWS variables${NC}"
  ERRORS=$((ERRORS + 1))
fi
echo ""

# Test 11: Check package.json has cloudinary
echo "11. Checking package.json has cloudinary dependencies..."
if grep -q "cloudinary" backend/package.json && grep -q "multer-storage-cloudinary" backend/package.json; then
  echo -e "${GREEN}✅ PASS: package.json has Cloudinary dependencies${NC}"
else
  echo -e "${RED}❌ FAIL: package.json missing Cloudinary dependencies${NC}"
  ERRORS=$((ERRORS + 1))
fi
echo ""

# Test 12: Check package.json doesn't have aws-sdk or multer-s3
echo "12. Checking package.json has no AWS dependencies..."
if ! grep -q "aws-sdk\|multer-s3" backend/package.json; then
  echo -e "${GREEN}✅ PASS: package.json has no AWS dependencies${NC}"
else
  echo -e "${RED}❌ FAIL: package.json still has AWS dependencies${NC}"
  ERRORS=$((ERRORS + 1))
fi
echo ""

# Test 13: Check documentation exists
echo "13. Checking documentation files..."
DOCS=0
[ -f "CLOUDINARY_QUICKSTART.md" ] && DOCS=$((DOCS + 1))
[ -f "CLOUDINARY_SETUP.md" ] && DOCS=$((DOCS + 1))
[ -f "MIGRATION_AWS_TO_CLOUDINARY.md" ] && DOCS=$((DOCS + 1))
[ -f "CLOUDINARY_MIGRATION_COMPLETE.md" ] && DOCS=$((DOCS + 1))

if [ "$DOCS" -eq 4 ]; then
  echo -e "${GREEN}✅ PASS: All documentation files exist${NC}"
else
  echo -e "${YELLOW}⚠️  WARNING: Only $DOCS/4 documentation files found${NC}"
  WARNINGS=$((WARNINGS + 1))
fi
echo ""

# Summary
echo "=================================================="
echo "📊 VERIFICATION SUMMARY"
echo "=================================================="
echo ""

if [ "$ERRORS" -eq 0 ]; then
  echo -e "${GREEN}✅ All critical checks passed!${NC}"
else
  echo -e "${RED}❌ $ERRORS critical issues found${NC}"
fi

if [ "$WARNINGS" -gt 0 ]; then
  echo -e "${YELLOW}⚠️  $WARNINGS warnings${NC}"
fi

echo ""

if [ "$ERRORS" -eq 0 ]; then
  echo "Migration is successful! 🎉"
  echo ""
  echo "Next steps:"
  echo "1. cd backend && npm install"
  echo "2. Create Cloudinary account at https://cloudinary.com"
  echo "3. Add credentials to backend/.env"
  echo "4. npm run dev"
  echo "5. Test upload at http://localhost:3000"
  echo ""
  echo "For more info, see:"
  echo "- CLOUDINARY_QUICKSTART.md (5 min setup)"
  echo "- CLOUDINARY_SETUP.md (complete guide)"
  echo "- CLOUDINARY_MIGRATION_COMPLETE.md (full info)"
  exit 0
else
  echo "⚠️  Migration has issues. Please review the failures above."
  exit 1
fi
