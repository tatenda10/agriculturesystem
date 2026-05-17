from pathlib import Path

from django.core.management.base import BaseCommand

from marketplace.price_ai import DEFAULT_ARTIFACT_PATH, save_price_insight_artifacts


class Command(BaseCommand):
    help = "Build and save the price insight model artifact for production deployments."

    def add_arguments(self, parser):
        parser.add_argument(
            "--output",
            type=str,
            default=str(DEFAULT_ARTIFACT_PATH),
            help="Destination path for the serialized artifact.",
        )

    def handle(self, *args, **options):
        output_path = Path(options["output"]).expanduser().resolve()
        saved_path = save_price_insight_artifacts(output_path)
        self.stdout.write(self.style.SUCCESS(f"Saved price insight artifact to {saved_path}"))
