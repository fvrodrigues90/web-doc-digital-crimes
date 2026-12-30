"""Frame-addressable model camera poses and annotations for documentary plates."""

from bisect import bisect_right
from dataclasses import dataclass
import math


def carry(a, b, amount):
    return tuple(x + (y - x) * amount for x, y in zip(a, b, strict=True))


@dataclass(frozen=True)
class ModelPose:
    center: tuple
    scale: float
    yaw: float
    pitch: float
    focus: tuple = (0., 0., 0.)

    def blend(self, other, amount):
        delta = math.remainder(other.yaw - self.yaw, math.tau)
        return ModelPose(
            carry(self.center, other.center, amount),
            self.scale + (other.scale - self.scale) * amount,
            self.yaw + delta * amount,
            self.pitch + (other.pitch - self.pitch) * amount,
            carry(self.focus, other.focus, amount),
        )

    def project(self, point, camera_matrix):
        x, y, _ = camera_matrix(self.yaw, self.pitch) @ tuple(
            coord - target for coord, target in zip(point, self.focus, strict=True)
        )
        return self.center[0] + x * self.scale, self.center[1] - y * self.scale


class ModelCameraTrack:
    """Use explicit stops for reading. Pose evaluation always follows the frame."""

    def __init__(self, *keys):
        if not keys or keys[0][0] < 0 or any(right[0] <= left[0] for left, right in zip(keys, keys[1:])):
            raise ValueError("Camera keyframes must be ordered and unique.")
        self.keys = keys
        self.frames = tuple(frame for frame, _ in keys)

    def at(self, frame):
        index = bisect_right(self.frames, frame)
        if index == 0:
            return self.keys[0][1]
        if index == len(self.keys):
            return self.keys[-1][1]
        start, a = self.keys[index - 1]
        end, b = self.keys[index]
        t = (frame - start) / (end - start)
        return a.blend(b, t ** 3 * (10 - 15 * t + 6 * t * t))


def draw_model_anchor(draw, source, destination, amount, color, radius=22):
    """Draw a ring and leader towards a projected model-space point."""
    if amount <= 0:
        return
    x, y = source
    dx, dy = destination[0] - x, destination[1] - y
    length = max(1., math.hypot(dx, dy))
    near = x + radius * dx / length, y + radius * dy / length
    elbow = near[0] + (destination[0] - near[0]) * .62, destination[1]
    draw.arc((x - radius, y - radius, x + radius, y + radius), -90, -90 + 360 * amount, fill="#111d25", width=9)
    draw.arc((x - radius, y - radius, x + radius, y + radius), -90, -90 + 360 * amount, fill=color, width=4)
    points = (near, elbow, destination)
    span = [math.dist(a, b) for a, b in zip(points, points[1:])]
    remaining = sum(span) * amount
    visible = [near]
    for a, b, distance in zip(points, points[1:], span):
        t = min(1., remaining / max(distance, .001))
        visible.append(carry(a, b, t))
        remaining -= distance
        if remaining <= 0:
            break
    draw.line(visible, fill="#101b22", width=7, joint="curve")
    draw.line(visible, fill=color, width=3, joint="curve")
