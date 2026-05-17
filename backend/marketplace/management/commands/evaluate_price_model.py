import json

from django.core.management.base import BaseCommand

from marketplace.price_ai import get_price_insight_service


class Command(BaseCommand):
    help = "Train the Zimbabwe horticulture Random Forest model and print evaluation metrics."

    def add_arguments(self, parser):
        parser.add_argument(
            "--pretty",
            action="store_true",
            help="Pretty-print the evaluation payload.",
        )

    def handle(self, *args, **options):
        service = get_price_insight_service()
        payload = service.evaluation_payload()
        indent = 2 if options["pretty"] else None
        self.stdout.write(json.dumps(payload, indent=indent, default=str))
