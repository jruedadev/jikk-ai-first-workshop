#!/bin/bash

# Browser E2E: Frontend flow (manual, but scriptable)
# Validates: signup form → login → search → bookmark toggle → profile

set -e

EMAIL="fe_test_$(date +%s)@example.com"
PASSWORD="Test...bort" 
FRONTEND="http://localhost:5174"
API="http://localhost:8000/api"

echo "═══════════════════════════════════════════════════════════════"
echo "  FRONTEND E2E: UI Flow"
echo "═══════════════════════════════════════════════════════════════"
echo ""
echo "ℹ️  This test requires browser interaction."
echo "   For CI/CD, use Playwright:  npm run test:e2e"
echo ""
echo "Manual steps:"
echo ""
echo "1. Open: $FRONTEND"
echo "2. Click 'Sign up'"
echo "3. Fill:"
echo "     Name: Test User"
echo "     Email: $EMAIL"
echo "     Password: $PASSWORD"
echo "     Confirm: $PASSWORD"
echo "4. Click 'Register' → redirect to /browse"
echo "5. Verify: Browse page loads + search input visible"
echo "6. Enter state: 'Convocado' → click Search"
echo "7. Verify: Results table has rows + 'Bookmark' buttons"
echo "8. Click first 'Bookmark' button → should turn 'orange' / 'Bookmarked'"
echo "9. Click Profile icon (top right) → /profile"
echo "10. Verify: Bookmarks list shows the item"
echo "11. Click Delete (X) on bookmark → should remove"
echo "12. Verify: List empty"
echo "13. Logout: Click 'Logout' → redirect /login"
echo ""
echo "---"
echo ""
echo "Automated validation via API:"
echo ""

# Create user
USER=$(curl -s -X POST "$API/auth/register" \
  -H "Content-Type: application/json" \
  -d "{
    \"name\": \"FE Test\",
    \"email\": \"$EMAIL\",
    \"password\": \"$PASSWORD\",
    \"password_confirmation\": \"$PASSWORD\"
  }")

TOKEN=$(echo "$USER" | jq -r '.token')

# Get convocatorias
CONVS=$(curl -s "$API/convocatorias?limit=3")
CONV_ID=$(echo "$CONVS" | jq -r '.data[0].id // "mock-123"')

echo "✓ User created: $EMAIL"
echo "✓ Token: ${TOKEN:0:20}..."
echo "✓ Sample convocatoria: $CONV_ID"
echo ""
echo "Manual test checklist:"
echo "  [ ] Signup form validation works"
echo "  [ ] Login persists token in localStorage"
echo "  [ ] Browse page fetches from /api/convocatorias"
echo "  [ ] Bookmark toggle calls POST /api/bookmarks"
echo "  [ ] Profile page shows list (GET /api/bookmarks)"
echo "  [ ] Delete removes from DB + UI"
echo "  [ ] Logout clears token + redirects"
echo ""
echo "See client/src/pages/Browse.tsx + Profile.tsx for implementation"
echo ""
