"""Install each function below, keeping the final RULES tuple intact."""
import math
from fractions import Fraction


# 01 · Turn a rental log into examples
def lag_pairs(counts):
    raise NotImplementedError("Install rule 1 · lag_pairs")


# 02 · Give tomorrow its own test
def time_split(counts, v, t):
    raise NotImplementedError("Install rule 2 · time_split")


# 03 · Fill a gap without borrowing the future
def fill_gaps(train, later):
    raise NotImplementedError("Install rule 3 · fill_gaps")


# 04 · Choose a cost for a forecast miss
def losses(predicted, actual):
    raise NotImplementedError("Install rule 4 · losses")


# 05 · Train the simplest useful model
def constant(counts):
    raise NotImplementedError("Install rule 5 · constant")


# 06 · Predict with a row of weights
def linear(rows, weights, bias):
    raise NotImplementedError("Install rule 6 · linear")


# 07 · Fit a least-squares line
def fit_line(points, q):
    raise NotImplementedError("Install rule 7 · fit_line")


# 08 · Read the gradient of the loss
def gradient(points, m, b):
    raise NotImplementedError("Install rule 8 · gradient")


# 09 · Walk downhill in small steps
def descend(points, m, b, d, steps):
    raise NotImplementedError("Install rule 9 · descend")


# 10 · Trade fit for stability with ridge
def ridge(points, q, penalty):
    raise NotImplementedError("Install rule 10 · ridge")


# 11 · Turn a score into a probability
def sigmoid(scores):
    raise NotImplementedError("Install rule 11 · sigmoid")


# 12 · Learn from a wrong probability
def logistic_step(rows):
    raise NotImplementedError("Install rule 12 · logistic_step")


# 13 · Read the four outcomes of an alert
def confusion(rows, threshold):
    raise NotImplementedError("Install rule 13 · confusion")


# 14 · Balance precision with recall
def f1(tp, fp, fn):
    raise NotImplementedError("Install rule 14 · f1")


# 15 · Choose a threshold by cost
def choose_threshold(rows, false_cost, missed_cost):
    raise NotImplementedError("Install rule 15 · choose_threshold")


# 16 · Catch the same station on both sides
def overlap(train, held):
    raise NotImplementedError("Install rule 16 · overlap")


# 17 · Carry a ruler from training to evaluation
def scale(train, later):
    raise NotImplementedError("Install rule 17 · scale")


# 18 · Vote among nearby examples
def nearest(rows, query, k):
    raise NotImplementedError("Install rule 18 · nearest")


# 19 · Test each neighbour without itself
def leave_one_out(rows, k):
    raise NotImplementedError("Install rule 19 · leave_one_out")


# 20 · Replay the forecast one morning at a time
def walk_forward(counts, w):
    raise NotImplementedError("Install rule 20 · walk_forward")


# 21 · Measure how well a question separates classes
def impurity(rows, cut):
    raise NotImplementedError("Install rule 21 · impurity")


# 22 · Train a one-question tree
def stump(rows, queries):
    raise NotImplementedError("Install rule 22 · stump")


# 23 · Grow a second layer of questions
def two_levels(rows, queries):
    raise NotImplementedError("Install rule 23 · two_levels")


# 24 · Combine an ensemble of trees
def forest(trees):
    raise NotImplementedError("Install rule 24 · forest")


# 25 · Boost a forecast by fitting its misses
def boost(targets, cuts):
    raise NotImplementedError("Install rule 25 · boost")


# 26 · Choose what it means for depots to be similar
def distances(rows, centre):
    raise NotImplementedError("Install rule 26 · distances")


# 27 · Find a representative station profile
def centroid(rows):
    raise NotImplementedError("Install rule 27 · centroid")


# 28 · Draw the borders between clusters
def assign(points, centres):
    raise NotImplementedError("Install rule 28 · assign")


# 29 · Run the k-means loop
def lloyd(points, centres, rounds):
    raise NotImplementedError("Install rule 29 · lloyd")


# 30 · Audit the cost of a clustering
def inertia(points, centres):
    raise NotImplementedError("Install rule 30 · inertia")


# 31 · Bend a straight model with ReLU
def rectify(values):
    raise NotImplementedError("Install rule 31 · rectify")


# 32 · Wire a dense hidden layer
def dense(features, weights, biases):
    raise NotImplementedError("Install rule 32 · dense")


# 33 · Normalize competing class scores
def softmax(scores):
    raise NotImplementedError("Install rule 33 · softmax")


# 34 · Pass a gradient back through a network
def backward(x, y, u, v):
    raise NotImplementedError("Install rule 34 · backward")


# 35 · Train both weights together
def train_unit(x, y, u, v, d, steps):
    raise NotImplementedError("Install rule 35 · train_unit")


# 36 · Audit features at the forecast deadline
def available(minutes, deadline):
    raise NotImplementedError("Install rule 36 · available")


# 37 · Fit four competing dispatch rules
def forecast(train, queries, model):
    raise NotImplementedError("Install rule 37 · forecast")


# 38 · Run a fair validation contest
def select(train, validation):
    raise NotImplementedError("Install rule 38 · select")


# 39 · Open the score by weather
def weather_report(rows):
    raise NotImplementedError("Install rule 39 · weather_report")


# 40 · Seal a forecast and open the holdout
def trial(train, validation, test):
    raise NotImplementedError("Install rule 40 · trial")


RULES = (
    lag_pairs,
    time_split,
    fill_gaps,
    losses,
    constant,
    linear,
    fit_line,
    gradient,
    descend,
    ridge,
    sigmoid,
    logistic_step,
    confusion,
    f1,
    choose_threshold,
    overlap,
    scale,
    nearest,
    leave_one_out,
    walk_forward,
    impurity,
    stump,
    two_levels,
    forest,
    boost,
    distances,
    centroid,
    assign,
    lloyd,
    inertia,
    rectify,
    dense,
    softmax,
    backward,
    train_unit,
    available,
    forecast,
    select,
    weather_report,
    trial,
)
