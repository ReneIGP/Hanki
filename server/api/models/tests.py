import json
import os
from rest_framework.test import APITestCase
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework import status

class PredictApiTests(APITestCase):
    def setUp(self):
        base_path = os.path.dirname(__file__)
        fixture_path = os.path.join(base_path, 'fixtures', 'landmarks.csv')

        try:
            # 2. Read the file content in binary mode
            with open(fixture_path, 'rb') as f:
                file_content = f.read()
        except FileNotFoundError:
            self.fail(f"Fixture file not found at: {fixture_path}. Please check the path and filename.")

        uploaded_file = SimpleUploadedFile(
            name='landmarks.csv',
            content=file_content,
            content_type='text/csv'
        )

        train_model = self.client.post('/api/models/train/', format='multipart', data={'file': uploaded_file})
        print(train_model.status_code)
        print(train_model.data)


        self.assertEqual(
            train_model.status_code, 
            status.HTTP_201_CREATED, 
            f"Failed training model during setup: {train_model.data}"
        )

        all_models = self.client.get('/api/models/')
        print("Available models:", all_models.data)

        self.assertEqual(
            all_models.status_code, 
            status.HTTP_200_OK, 
            f"Failed loading model data"
        )

        select_model = self.client.put('api/models/1/select/')
        
        self.assertEqual(
            select_model.status_code, 
            status.HTTP_200_OK, 
            f"Failed selecting model"
        )

    def load_fixture(self, filename):
        """Helper to load JSON data from fixtures directory."""
        base_path = os.path.dirname(__file__)
        fixture_path = os.path.join(base_path, 'fixtures', filename)
        if not os.path.exists(fixture_path):
            raise FileNotFoundError(f"Fixture {filename} not found at {fixture_path}")
        with open(fixture_path, 'r') as f:
            return json.load(f)
        
    def test_predict_letters(self):
        # Define letters to test (must match your fixture filenames)
        letters_to_test = [
            'A','B','C','D','E','F','G','H','I','J',
            'K','L','M','N','O','P','Q','R','S','T',
            'U','V','W','X','Y','Z'
        ]

        for letter in letters_to_test:
            with self.subTest(letter=letter):
                # Load the specific JSON payload for this letter
                payload = self.load_fixture(f"{letter}.json")
                print(f"Testing letter: {letter}")

                # Make the Request
                response = self.client.post('/api/models/predict/', payload, format='json')

                # Assertions
                self.assertEqual(
                    response.status_code, 
                    status.HTTP_200_OK, 
                    f"Failed on letter {letter}: {response.data}"
                )
                self.assertEqual(
                    response.data['prediction'], 
                    letter,
                    f"Model prediction mismatch. Expected {letter}, got {response.data.get('prediction')}"
                )