"""Fill in the three TODOs. See CHOICES.md and run python3 test_choices.py."""
import sys

from journeys import Label, format_choices, read


def dominates(a, b):
    """Is a strictly preferable to b given the two objectives?"""
    # TODO 1. Equal pairs do not dominate each other.
    return False


def extend(previous, ride, change):
    """Return a new label, or None if this ride cannot extend the journey."""
    # TODO 2. Handle the first boarding and later connections separately.
    return None


def choices(request):
    start = Label(0, request.ready, 0, None)
    if request.source == request.goal:
        return [start]
    layer = {request.source: start}
    best = []
    # TODO 3. Build the next layer in a fresh dictionary and keep
    # improvements at the goal. There are at most request.stops - 1 layers
    # after layer zero. Use label.key() to break ties within a layer.
    return best


if __name__ == "__main__":
    print(format_choices(choices(read(sys.stdin))))
