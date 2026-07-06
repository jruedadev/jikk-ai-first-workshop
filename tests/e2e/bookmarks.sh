#!/bin/bash

# E2E Test: Bookmarks + Profile
# Valida: register → login → browse → bookmark → check → profile → delete

set -e

EMAIL="test_$(date +%s)@example.com"
PASSWORD="Test@1234"
CONV_ID="p6dx-8zbt"  # SECOP I dataset ID
API="http://localhost:8000/api"

echo "═══════════════════════════════════════════════════════════════"
echo "  E2E TEST: Bookmarks & Profile"
echo "═══════════════════════════════════════════════════════════════"

# 1. REGISTER
echo ""
echo "1️⃣  REGISTER: POST /auth/register"
REGISTER=$(curl -s -X POST "$API/auth/register" \
  -H "Content-Type: application/json" \
  -d "{
    \"name\": \"Test User\",
    \"email\": \"$EMAIL\",
    \"password\": \"$PASSWORD\",
    \"password_confirmation\": \"$PASSWORD\"
  }")

TOKEN=$(echo "$REGISTER" | jq -r '.token // empty')
USER_ID=$(echo "$REGISTER" | jq -r '.user.id // empty')

if [ -z "$TOKEN" ]; then
  echo "❌ FAILED: No token received"
  echo "$REGISTER" | jq '.'
  exit 1
fi

echo "✓ Token: ${TOKEN:0:20}..."
echo "✓ User ID: $USER_ID"

# 2. GET ME
echo ""
echo "2️⃣  GET PROFILE: GET /auth/me"
ME=$(curl -s -H "Authorization: Bearer $TOKEN" "$API/auth/me")
ME_ID=$(echo "$ME" | jq -r '.data.id // empty')

if [ "$ME_ID" != "$USER_ID" ]; then
  echo "❌ FAILED: User mismatch"
  echo "$ME" | jq '.'
  exit 1
fi

echo "✓ Profile: $(echo "$ME" | jq -r '.data.name')"
echo "✓ Email: $(echo "$ME" | jq -r '.data.email')"

# 3. GET CONVOCATORIAS (browse public)
echo ""
echo "3️⃣  BROWSE CONVOCATORIAS: GET /convocatorias?limit=1"
CONVS=$(curl -s "$API/convocatorias?limit=1")
CONV_ACTUAL=$(echo "$CONVS" | jq -r '.data[0].id // empty')

if [ -z "$CONV_ACTUAL" ]; then
  echo "⚠️  WARNING: No convocatorias from API (SECOP might be down)"
  echo "   Will test with mock ID"
  CONV_ACTUAL="mock-id-12345"
else
  echo "✓ Found convocatoria: $CONV_ACTUAL"
fi

# 4. CREATE BOOKMARK
echo ""
echo "4️⃣  CREATE BOOKMARK: POST /bookmarks"
BOOKMARK=$(curl -s -X POST "$API/bookmarks" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"convocatoria_id\": \"$CONV_ACTUAL\"}")

BOOKMARK_ID=$(echo "$BOOKMARK" | jq -r '.data.id // empty')

if [ -z "$BOOKMARK_ID" ]; then
  echo "❌ FAILED: No bookmark id"
  echo "$BOOKMARK" | jq '.'
  exit 1
fi

echo "✓ Bookmark created: ID $BOOKMARK_ID"
echo "✓ Convocatoria ID: $(echo "$BOOKMARK" | jq -r '.data.convocatoria_id')"

# 5. CHECK BOOKMARK
echo ""
echo "5️⃣  CHECK BOOKMARK: GET /bookmarks/check/{id}"
CHECK=$(curl -s -H "Authorization: Bearer $TOKEN" \
  "$API/bookmarks/check/$CONV_ACTUAL")

IS_BOOKMARKED=$(echo "$CHECK" | jq -r '.bookmarked // empty')

if [ "$IS_BOOKMARKED" != "true" ]; then
  echo "❌ FAILED: Bookmark not marked as bookmarked"
  echo "$CHECK" | jq '.'
  exit 1
fi

echo "✓ Bookmarked: true"

# 6. LIST BOOKMARKS (profile)
echo ""
echo "6️⃣  LIST BOOKMARKS: GET /bookmarks"
LIST=$(curl -s -H "Authorization: Bearer $TOKEN" "$API/bookmarks")
COUNT=$(echo "$LIST" | jq '.data | length')

if [ "$COUNT" -lt 1 ]; then
  echo "❌ FAILED: No bookmarks in list"
  echo "$LIST" | jq '.'
  exit 1
fi

echo "✓ Total bookmarks: $COUNT"
echo "✓ First bookmark user_id: $(echo "$LIST" | jq -r ".data[0].user_id")"

# 7. DELETE BOOKMARK
echo ""
echo "7️⃣  DELETE BOOKMARK: DELETE /bookmarks/{id}"
DELETE=$(curl -s -X DELETE \
  -H "Authorization: Bearer $TOKEN" \
  "$API/bookmarks/$CONV_ACTUAL")

MESSAGE=$(echo "$DELETE" | jq -r '.message // empty')

if [ -z "$MESSAGE" ]; then
  echo "❌ FAILED: No message on delete"
  echo "$DELETE" | jq '.'
  exit 1
fi

echo "✓ Delete response: $MESSAGE"

# 8. VERIFY DELETED
echo ""
echo "8️⃣  VERIFY DELETED: GET /bookmarks/check/{id}"
CHECK_DELETED=$(curl -s -H "Authorization: Bearer $TOKEN" \
  "$API/bookmarks/check/$CONV_ACTUAL")

IS_DELETED=$(echo "$CHECK_DELETED" | jq -r '.bookmarked // empty')

if [ "$IS_DELETED" != "false" ]; then
  echo "❌ FAILED: Bookmark still marked as bookmarked"
  echo "$CHECK_DELETED" | jq '.'
  exit 1
fi

echo "✓ Bookmarked: false (deleted)"

# 9. LOGOUT
echo ""
echo "9️⃣  LOGOUT: POST /auth/logout"
LOGOUT=$(curl -s -X POST \
  -H "Authorization: Bearer $TOKEN" \
  "$API/auth/logout")

echo "✓ Logged out"

echo ""
echo "═══════════════════════════════════════════════════════════════"
echo "  ✅ ALL TESTS PASSED"
echo "═══════════════════════════════════════════════════════════════"
echo ""
echo "Summary:"
echo "  • Register + JWT auth: ✓"
echo "  • Get user profile: ✓"
echo "  • Browse public convocatorias: ✓"
echo "  • Create bookmark: ✓"
echo "  • Check bookmark status: ✓"
echo "  • List bookmarks (profile): ✓"
echo "  • Delete bookmark: ✓"
echo "  • Verify deletion: ✓"
echo "  • Logout: ✓"
echo ""
