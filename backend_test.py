import requests
import sys
import json
from datetime import datetime

class MedLinguaAPITester:
    def __init__(self, base_url="https://balkan-med-trainer.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json()
                except:
                    return True, response.text
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}...")
                self.failed_tests.append({
                    "test": name,
                    "expected": expected_status,
                    "actual": response.status_code,
                    "response": response.text[:200]
                })
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append({
                "test": name,
                "error": str(e)
            })
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root API", "GET", "", 200)

    def test_categories(self):
        """Test categories endpoint"""
        success, response = self.run_test("Get Categories", "GET", "categories", 200)
        if success and isinstance(response, list):
            print(f"   Found {len(response)} categories")
            for cat in response[:2]:  # Show first 2 categories
                print(f"   - {cat.get('name_de', 'Unknown')}")
        return success, response

    def test_vocabulary(self):
        """Test vocabulary endpoints"""
        # Test get all vocabulary
        success, response = self.run_test("Get All Vocabulary", "GET", "vocabulary", 200, params={"limit": 10})
        if success and isinstance(response, list):
            print(f"   Found {len(response)} vocabulary terms")
            if len(response) > 0:
                term = response[0]
                print(f"   Sample: {term.get('german', 'Unknown')} -> {term.get('croatian', 'N/A')}")
        
        # Test vocabulary by category
        success2, _ = self.run_test("Get Vocabulary by Category", "GET", "vocabulary", 200, 
                                   params={"category": "Medikamente", "limit": 5})
        
        return success and success2

    def test_translation(self):
        """Test translation endpoint"""
        test_data = {
            "text": "Aspirin",
            "target_language": "croatian"
        }
        success, response = self.run_test("Translation", "POST", "translate", 200, data=test_data)
        if success and isinstance(response, dict):
            print(f"   Translation: {response.get('original')} -> {response.get('translated')}")
            print(f"   Phonetic: {response.get('phonetic')}")
        return success, response

    def test_tts(self):
        """Test text-to-speech endpoint"""
        test_data = {"text": "Hallo"}
        success, response = self.run_test("Text-to-Speech", "POST", "tts", 200, data=test_data)
        if success and isinstance(response, dict):
            audio_data = response.get('audio_base64', '')
            print(f"   Audio data length: {len(audio_data)} characters")
        return success, response

    def test_quiz_generation(self):
        """Test quiz generation"""
        test_data = {
            "category": "Medikamente",
            "count": 3,
            "language": "croatian"
        }
        success, response = self.run_test("Quiz Generation", "POST", "quiz/generate", 200, data=test_data)
        if success and isinstance(response, list):
            print(f"   Generated {len(response)} quiz questions")
            if len(response) > 0:
                q = response[0]
                print(f"   Sample question: {q.get('question', 'Unknown')[:50]}...")
        return success, response

    def test_progress(self):
        """Test progress endpoints"""
        # Test get progress
        success, response = self.run_test("Get Progress", "GET", "progress", 200, 
                                         params={"language": "croatian", "category": "Medikamente"})
        if success and isinstance(response, dict):
            print(f"   Progress: {response.get('completed_terms', 0)}/{response.get('total_terms', 0)}")
        
        return success, response

def main():
    print("🏥 MedLingua Balkan API Testing")
    print("=" * 50)
    
    tester = MedLinguaAPITester()
    
    # Test basic connectivity
    print("\n📡 Testing Basic Connectivity...")
    tester.test_root_endpoint()
    
    # Test core endpoints
    print("\n📚 Testing Core Endpoints...")
    tester.test_categories()
    tester.test_vocabulary()
    
    # Test AI features
    print("\n🤖 Testing AI Features...")
    tester.test_translation()
    tester.test_tts()
    tester.test_quiz_generation()
    
    # Test progress tracking
    print("\n📊 Testing Progress Tracking...")
    tester.test_progress()
    
    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 Final Results:")
    print(f"   Tests Run: {tester.tests_run}")
    print(f"   Tests Passed: {tester.tests_passed}")
    print(f"   Tests Failed: {len(tester.failed_tests)}")
    print(f"   Success Rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    if tester.failed_tests:
        print(f"\n❌ Failed Tests:")
        for failure in tester.failed_tests:
            print(f"   - {failure.get('test', 'Unknown')}: {failure.get('error', failure.get('response', 'Unknown error'))}")
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())