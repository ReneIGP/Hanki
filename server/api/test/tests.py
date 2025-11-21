from rest_framework.test import APITestCase

class TestTestViewEndpoint(APITestCase):
    """
    Test suite for the TestViewViewSet's list endpoint.
    """
    def test_test_endpoint_get_request(self):
        """
        Ensure the '/api/test/' list endpoint returns the expected status code and data.
        """
        url = '/api/test/'
        
        # 1. Perform the GET request
        response = self.client.get(url)

        # 2. Assert the status code
        self.assertEqual(response.status_code, 200, 
                         f"Expected HTTP 200 OK, but received {response.status_code}")

        # 3. Assert the response data
        expected_data = {"message": "test ok"}
        self.assertEqual(response.data, expected_data, 
                         f"Expected data {expected_data}, but received {response.data}")

        print("\nTest passed successfully:")
        print(f"  Request URL: {url}")
        print(f"  Status Code: {response.status_code}")
        print(f"  Response Data: {response.data}")