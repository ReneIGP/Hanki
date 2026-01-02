from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from .serlializer import UserRegistrationSerializer
from django.db.models import Count, Case, When, Value, F, FloatField

@api_view(['POST'])
@permission_classes([AllowAny])
def signup(request):
    """
    User registration endpoint.
    Returns JWT tokens upon successful registration.
    """
    serializer = UserRegistrationSerializer(data=request.data)
    
    if serializer.is_valid():
        user = serializer.save()
        
        # Generate JWT tokens for the new user
        refresh = RefreshToken.for_user(user)
        
        return Response({
            'user': {
                'username': user.username,
                'email': user.email,
                'first_name': user.first_name,
                'last_name': user.last_name,
            },
            'tokens': {
                'refresh': str(refresh),
                'access': str(refresh.access_token),
            },
            'message': 'User registered successfully'
        }, status=status.HTTP_201_CREATED)
    
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def profile(request):
    """
    Protected endpoint that requires JWT authentication.
    Returns the authenticated user's profile information.
    """
    user = request.user
    
    return Response({
        'id': user.id,
        'username': user.username,
        'email': user.email,
        'first_name': user.first_name,
        'last_name': user.last_name,
        'is_staff': user.is_staff,
        'date_joined': user.date_joined,
    }, status=status.HTTP_200_OK)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def getStats(request): 
    """
    Returns user statistics from their saved predictions
    """
    user = request.user
    predictions = user.predictions.annotate(
        match=Case(
            When(predicted_letter=F('target_letter'), then=Value(1)),
            default=Value(0),
            output_field=FloatField()
        )
    )
    # Group by target_letter and calculate statistics for each letter
    stats = predictions.values('target_letter').annotate(
        total_count=Count('target_letter'), 
        matched_count=Count('match', filter=Case(
            When(match=1, then=Value(1)),
            default=Value(0),
            output_field=FloatField()
        )), 
    )
    
    for stat in stats:
        if stat['total_count'] > 0:
            stat['match_percentage'] = (stat['matched_count'] / stat['total_count']) * 100
        else:
            stat['match_percentage'] = 0

    return Response(stats, status=status.HTTP_200_OK)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def is_staff(request): 
    """
    Returns info if user is a staff member
    """
    return Response({
        'is_staff': request.user.is_staff 
    }, status=status.HTTP_200_OK)