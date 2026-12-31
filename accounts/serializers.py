from django.db import transaction,IntegrityError
from rest_framework import serializers
from .models import CustomUser
import logging
logger = logging.getLogger(__name__)

# Used to display user details
class UserSerializer(serializers.ModelSerializer):

    class Meta:
        model = CustomUser
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'role',
        ]
        read_only_fields = ['id']


# Used for user registration
class UserRegistrationSerializer(serializers.ModelSerializer):

    password = serializers.CharField(
        write_only=True,
        min_length=8
    )

    class Meta:
        model = CustomUser
        fields = [
            'id',
            'username',
            'email',
            'password',
            'first_name',
            'last_name',
            'role',
        ]
        read_only_fields = ['id']

    def create(self, validated_data):
        user = CustomUser.objects.create_user(**validated_data)
        return user


# Used by Admin to update user details and roles

class AdminUserSerializer(serializers.ModelSerializer):

    password = serializers.CharField(
        write_only=True,
        required=False,
        min_length=8
    )

    class Meta:
        model = CustomUser
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'role',
            'is_active',
            'password',
        ]
        read_only_fields = ['id']

    def create(self, validated_data):
        password = validated_data.pop('password', None)

        if not password:
            raise serializers.ValidationError({
                'password': 'Password is required.'
            })

        try:
            with transaction.atomic():
                user = CustomUser.objects.create_user(
                    password=password,
                    **validated_data
                )

            return user

        except IntegrityError:
            logger.exception("Database conflict while creating a user.")
            raise serializers.ValidationError({
                'username': 'A user with these details already exists.'
            })

        except Exception:
            logger.exception("Unexpected error while creating a user.")
            raise serializers.ValidationError({
                'detail': 'Unable to create user. Please try again.'
            })

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)

        try:
            with transaction.atomic():

                for field, value in validated_data.items():
                    setattr(instance, field, value)

                if password:
                    instance.set_password(password)

                instance.save()

            return instance

        except IntegrityError:
            logger.exception("Database conflict while updating a user.")
            raise serializers.ValidationError({
                'error': 'Unable to update user due to a database conflict.'
            })

        except Exception:
            logger.exception("Unexpected error while updating a user.")
            raise serializers.ValidationError({
                'detail': 'Unable to update user. Please try again.'
            })